import os
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

REPO_ROOT = Path(__file__).resolve().parent.parent
BACKEND_DIR = REPO_ROOT / "backend"
sys.path.insert(0, str(BACKEND_DIR))


@pytest.fixture()
def client(tmp_path, monkeypatch):
    db_path = tmp_path / "test_spotifree.db"
    upload_dir = tmp_path / "uploads"
    monkeypatch.setenv("SPOTIFREE_DB_PATH", str(db_path))
    monkeypatch.setenv("SPOTIFREE_UPLOAD_DIR", str(upload_dir))

    # Reload utils/database/server env-dependent paths cleanly
    import utils
    import database
    import server

    utils.UPLOAD_DIR = upload_dir.resolve()
    utils.AUDIO_DIR = utils.UPLOAD_DIR / "audio"
    utils.COVER_DIR = utils.UPLOAD_DIR / "covers"
    database.init_db()
    utils.ensure_upload_dirs()

    with TestClient(server.app) as test_client:
        yield test_client


def _get_sample_mp3_bytes() -> bytes:
    sample_path = BACKEND_DIR / "uploads" / "audio" / "4c923eb0-da73-4ee8-bb02-c3b87fe530d4.mp3"
    if sample_path.exists():
        return sample_path.read_bytes()
    pytest.skip("Sample MP3 fixture not found")


def test_health_and_security_headers(client):
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json() == {"status": "ok"}
    assert res.headers.get("X-Content-Type-Options") == "nosniff"
    assert res.headers.get("X-Frame-Options") == "DENY"
    assert res.headers.get("Referrer-Policy") == "no-referrer"


def test_path_traversal_blocked(client):
    for bad_name in ["../../etc/passwd", "../server.py", "not-a-uuid.mp3", "..\\..\\windows\\win.ini"]:
        r1 = client.get(f"/api/audio/{bad_name}")
        assert r1.status_code == 404
        r2 = client.get(f"/api/covers/{bad_name}")
        assert r2.status_code == 404


def test_reject_invalid_mp3_upload(client):
    # Non-mp3 extension
    res = client.post(
        "/api/songs/upload",
        files={"files": ("malware.exe", b"MZ\x90\x00", "application/octet-stream")},
    )
    assert res.status_code == 400

    # Fake .mp3 with invalid bytes
    res2 = client.post(
        "/api/songs/upload",
        files={"files": ("fake.mp3", b"not an mp3 file at all", "audio/mpeg")},
    )
    assert res2.status_code == 400


def test_upload_edit_like_playlist_and_delete_flow(client):
    mp3_bytes = _get_sample_mp3_bytes()

    # 1. Upload MP3
    up = client.post(
        "/api/songs/upload",
        files={"files": ("minha_musica_teste.mp3", mp3_bytes, "audio/mpeg")},
    )
    assert up.status_code == 200
    songs = up.json()
    assert len(songs) == 1
    song = songs[0]
    song_id = song["id"]
    assert song["duration"] > 0

    # 2. Stream audio
    audio_res = client.get(f"/api/audio/{song['audioFile']}")
    assert audio_res.status_code == 200
    assert audio_res.headers.get("Accept-Ranges") == "bytes"

    # 3. Edit song metadata
    edit_res = client.put(
        f"/api/songs/{song_id}",
        json={"title": "Novo Título", "artist": "Artista Local", "album": "Álbum Caseiro"},
    )
    assert edit_res.status_code == 200
    assert edit_res.json()["title"] == "Novo Título"

    # 4. Toggle like
    like_res = client.put(f"/api/songs/{song_id}/like")
    assert like_res.status_code == 200
    assert like_res.json()["liked"] is True

    # 5. Create playlist & bulk add
    pl_res = client.post("/api/playlists", json={"name": "Favoritas PC", "description": "Só minhas"})
    assert pl_res.status_code == 200
    pl_id = pl_res.json()["id"]

    bulk_res = client.post(f"/api/playlists/{pl_id}/songs/bulk", json={"song_ids": [song_id]})
    assert bulk_res.status_code == 200
    assert bulk_res.json()["added"] == 1

    # Verify song is in playlist
    pl_get = client.get(f"/api/playlists/{pl_id}")
    assert pl_get.status_code == 200
    assert song_id in pl_get.json()["songs"]

    # 6. Search safely (including LIKE wildcard chars)
    search_res = client.get("/api/search", params={"q": "Novo"})
    assert search_res.status_code == 200
    assert len(search_res.json()["songs"]) == 1

    wildcard_res = client.get("/api/search", params={"q": "%_"})
    assert wildcard_res.status_code == 200
    assert len(wildcard_res.json()["songs"]) == 0

    # 7. Delete song & verify cleanup
    del_res = client.delete(f"/api/songs/{song_id}")
    assert del_res.status_code == 200
    assert client.get(f"/api/songs/{song_id}").status_code == 404
    assert client.get(f"/api/audio/{song['audioFile']}").status_code == 404

    # 8. Delete playlist
    del_pl = client.delete(f"/api/playlists/{pl_id}")
    assert del_pl.status_code == 200

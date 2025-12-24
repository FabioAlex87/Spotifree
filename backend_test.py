#!/usr/bin/env python3
"""
Comprehensive Backend Testing for Spotify Clone
Tests all API endpoints according to the review request
"""

import requests
import json
import os
import tempfile
from pathlib import Path
import time
from typing import Dict, Any, List

# Backend URL from frontend .env
BACKEND_URL = "https://personal-spotify-11.preview.emergentagent.com/api"

class SpotifyCloneAPITester:
    def __init__(self):
        self.base_url = BACKEND_URL
        self.session = requests.Session()
        self.uploaded_songs = []
        self.created_playlists = []
        
    def log(self, message: str, level: str = "INFO"):
        """Log test messages"""
        print(f"[{level}] {message}")
        
    def create_test_mp3_file(self) -> str:
        """Create a minimal valid MP3 file for testing"""
        # Create a minimal MP3 file with ID3 header
        mp3_data = b'\xff\xfb\x90\x00' + b'\x00' * 1000  # Minimal MP3 frame
        
        temp_file = tempfile.NamedTemporaryFile(suffix='.mp3', delete=False)
        temp_file.write(mp3_data)
        temp_file.close()
        
        return temp_file.name
        
    def test_api_health(self) -> bool:
        """Test if API is responding"""
        try:
            response = self.session.get(f"{self.base_url}/")
            if response.status_code == 200:
                self.log("✅ API Health Check: PASSED")
                return True
            else:
                self.log(f"❌ API Health Check: FAILED - Status {response.status_code}")
                return False
        except Exception as e:
            self.log(f"❌ API Health Check: FAILED - {str(e)}")
            return False
            
    def test_songs_api(self) -> Dict[str, Any]:
        """Test complete Songs API flow"""
        results = {
            "get_empty_songs": False,
            "upload_song": False,
            "get_songs_after_upload": False,
            "get_single_song": False,
            "toggle_like": False,
            "serve_audio": False
        }
        
        self.log("=== TESTING SONGS API ===")
        
        # 1. GET /api/songs - should return empty array initially
        try:
            response = self.session.get(f"{self.base_url}/songs")
            if response.status_code == 200:
                songs = response.json()
                if isinstance(songs, list):
                    results["get_empty_songs"] = True
                    self.log(f"✅ GET /songs: PASSED - Found {len(songs)} existing songs")
                else:
                    self.log("❌ GET /songs: FAILED - Response is not a list")
            else:
                self.log(f"❌ GET /songs: FAILED - Status {response.status_code}")
        except Exception as e:
            self.log(f"❌ GET /songs: FAILED - {str(e)}")
            
        # 2. POST /api/songs/upload - upload MP3 file
        try:
            test_mp3_path = self.create_test_mp3_file()
            
            with open(test_mp3_path, 'rb') as f:
                files = {'files': ('test_song.mp3', f, 'audio/mpeg')}
                response = self.session.post(f"{self.base_url}/songs/upload", files=files)
                
            os.unlink(test_mp3_path)  # Clean up temp file
            
            if response.status_code == 200:
                uploaded = response.json()
                if isinstance(uploaded, list) and len(uploaded) > 0:
                    self.uploaded_songs.extend(uploaded)
                    results["upload_song"] = True
                    self.log(f"✅ POST /songs/upload: PASSED - Uploaded {len(uploaded)} songs")
                else:
                    self.log("❌ POST /songs/upload: FAILED - No songs returned")
            else:
                self.log(f"❌ POST /songs/upload: FAILED - Status {response.status_code}")
                self.log(f"Response: {response.text}")
        except Exception as e:
            self.log(f"❌ POST /songs/upload: FAILED - {str(e)}")
            
        # 3. GET /api/songs - verify uploaded songs appear
        try:
            response = self.session.get(f"{self.base_url}/songs")
            if response.status_code == 200:
                songs = response.json()
                if isinstance(songs, list) and len(songs) > 0:
                    results["get_songs_after_upload"] = True
                    self.log(f"✅ GET /songs after upload: PASSED - Found {len(songs)} songs")
                    # Update our uploaded songs list with all songs
                    self.uploaded_songs = songs
                else:
                    self.log("❌ GET /songs after upload: FAILED - No songs found")
            else:
                self.log(f"❌ GET /songs after upload: FAILED - Status {response.status_code}")
        except Exception as e:
            self.log(f"❌ GET /songs after upload: FAILED - {str(e)}")
            
        # 4. GET /api/songs/{id} - get specific song
        if self.uploaded_songs:
            try:
                song_id = self.uploaded_songs[0]['_id']  # Use _id field
                response = self.session.get(f"{self.base_url}/songs/{song_id}")
                if response.status_code == 200:
                    song = response.json()
                    if '_id' in song and song['_id'] == song_id:
                        results["get_single_song"] = True
                        self.log(f"✅ GET /songs/{song_id}: PASSED")
                    else:
                        self.log("❌ GET /songs/{id}: FAILED - Song ID mismatch")
                else:
                    self.log(f"❌ GET /songs/{song_id}: FAILED - Status {response.status_code}")
            except Exception as e:
                self.log(f"❌ GET /songs/{{id}}: FAILED - {str(e)}")
                
        # 5. PUT /api/songs/{id}/like - toggle like status
        if self.uploaded_songs:
            try:
                song_id = self.uploaded_songs[0]['_id']  # Use _id field
                response = self.session.put(f"{self.base_url}/songs/{song_id}/like")
                if response.status_code == 200:
                    result = response.json()
                    if 'liked' in result and isinstance(result['liked'], bool):
                        results["toggle_like"] = True
                        self.log(f"✅ PUT /songs/{song_id}/like: PASSED - Liked: {result['liked']}")
                    else:
                        self.log("❌ PUT /songs/{id}/like: FAILED - Invalid response format")
                else:
                    self.log(f"❌ PUT /songs/{song_id}/like: FAILED - Status {response.status_code}")
            except Exception as e:
                self.log(f"❌ PUT /songs/{{id}}/like: FAILED - {str(e)}")
                
        # 6. GET /api/audio/{filename} - serve audio files
        if self.uploaded_songs and self.uploaded_songs[0].get('audioFile'):
            try:
                audio_filename = self.uploaded_songs[0]['audioFile']
                response = self.session.get(f"{self.base_url}/audio/{audio_filename}")
                if response.status_code == 200:
                    if response.headers.get('content-type', '').startswith('audio/'):
                        results["serve_audio"] = True
                        self.log(f"✅ GET /audio/{audio_filename}: PASSED")
                    else:
                        self.log("❌ GET /audio/{filename}: FAILED - Wrong content type")
                else:
                    self.log(f"❌ GET /audio/{audio_filename}: FAILED - Status {response.status_code}")
            except Exception as e:
                self.log(f"❌ GET /audio/{{filename}}: FAILED - {str(e)}")
                
        return results
        
    def test_playlists_api(self) -> Dict[str, Any]:
        """Test Playlists API"""
        results = {
            "create_playlist": False,
            "get_playlists": False,
            "get_single_playlist": False,
            "add_song_to_playlist": False,
            "remove_song_from_playlist": False,
            "update_playlist": False,
            "delete_playlist": False
        }
        
        self.log("=== TESTING PLAYLISTS API ===")
        
        # 1. POST /api/playlists - create new playlist
        try:
            playlist_data = {
                "name": "Minha Lista de Teste",
                "description": "Lista criada para testes automatizados"
            }
            response = self.session.post(f"{self.base_url}/playlists", json=playlist_data)
            if response.status_code == 200:
                playlist = response.json()
                if '_id' in playlist and playlist['name'] == playlist_data['name']:  # Use _id field
                    self.created_playlists.append(playlist)
                    results["create_playlist"] = True
                    self.log(f"✅ POST /playlists: PASSED - Created playlist '{playlist['name']}'")
                else:
                    self.log("❌ POST /playlists: FAILED - Invalid response format")
            else:
                self.log(f"❌ POST /playlists: FAILED - Status {response.status_code}")
                self.log(f"Response: {response.text}")
        except Exception as e:
            self.log(f"❌ POST /playlists: FAILED - {str(e)}")
            
        # 2. GET /api/playlists - list all playlists
        try:
            response = self.session.get(f"{self.base_url}/playlists")
            if response.status_code == 200:
                playlists = response.json()
                if isinstance(playlists, list):
                    results["get_playlists"] = True
                    self.log(f"✅ GET /playlists: PASSED - Found {len(playlists)} playlists")
                else:
                    self.log("❌ GET /playlists: FAILED - Response is not a list")
            else:
                self.log(f"❌ GET /playlists: FAILED - Status {response.status_code}")
        except Exception as e:
            self.log(f"❌ GET /playlists: FAILED - {str(e)}")
            
        # 3. GET /api/playlists/{id} - get specific playlist
        if self.created_playlists:
            try:
                playlist_id = self.created_playlists[0]['_id']  # Use _id field
                response = self.session.get(f"{self.base_url}/playlists/{playlist_id}")
                if response.status_code == 200:
                    playlist = response.json()
                    if '_id' in playlist and playlist['_id'] == playlist_id:
                        results["get_single_playlist"] = True
                        self.log(f"✅ GET /playlists/{playlist_id}: PASSED")
                    else:
                        self.log("❌ GET /playlists/{id}: FAILED - Playlist ID mismatch")
                else:
                    self.log(f"❌ GET /playlists/{playlist_id}: FAILED - Status {response.status_code}")
            except Exception as e:
                self.log(f"❌ GET /playlists/{{id}}: FAILED - {str(e)}")
                
        # 4. POST /api/playlists/{id}/songs/{songId} - add song to playlist
        if self.created_playlists and self.uploaded_songs:
            try:
                playlist_id = self.created_playlists[0]['_id']  # Use _id field
                song_id = self.uploaded_songs[0]['_id']  # Use _id field
                response = self.session.post(f"{self.base_url}/playlists/{playlist_id}/songs/{song_id}")
                if response.status_code == 200:
                    result = response.json()
                    if 'message' in result:
                        results["add_song_to_playlist"] = True
                        self.log(f"✅ POST /playlists/{playlist_id}/songs/{song_id}: PASSED")
                    else:
                        self.log("❌ POST /playlists/{id}/songs/{songId}: FAILED - Invalid response")
                else:
                    self.log(f"❌ POST /playlists/{playlist_id}/songs/{song_id}: FAILED - Status {response.status_code}")
            except Exception as e:
                self.log(f"❌ POST /playlists/{{id}}/songs/{{songId}}: FAILED - {str(e)}")
                
        # 5. DELETE /api/playlists/{id}/songs/{songId} - remove song from playlist
        if self.created_playlists and self.uploaded_songs:
            try:
                playlist_id = self.created_playlists[0]['_id']  # Use _id field
                song_id = self.uploaded_songs[0]['_id']  # Use _id field
                response = self.session.delete(f"{self.base_url}/playlists/{playlist_id}/songs/{song_id}")
                if response.status_code == 200:
                    result = response.json()
                    if 'message' in result:
                        results["remove_song_from_playlist"] = True
                        self.log(f"✅ DELETE /playlists/{playlist_id}/songs/{song_id}: PASSED")
                    else:
                        self.log("❌ DELETE /playlists/{id}/songs/{songId}: FAILED - Invalid response")
                else:
                    self.log(f"❌ DELETE /playlists/{playlist_id}/songs/{song_id}: FAILED - Status {response.status_code}")
            except Exception as e:
                self.log(f"❌ DELETE /playlists/{{id}}/songs/{{songId}}: FAILED - {str(e)}")
                
        # 6. PUT /api/playlists/{id} - update playlist
        if self.created_playlists:
            try:
                playlist_id = self.created_playlists[0]['_id']  # Use _id field
                update_data = {
                    "name": "Lista Atualizada",
                    "description": "Descrição atualizada nos testes"
                }
                response = self.session.put(f"{self.base_url}/playlists/{playlist_id}", json=update_data)
                if response.status_code == 200:
                    playlist = response.json()
                    if playlist['name'] == update_data['name']:
                        results["update_playlist"] = True
                        self.log(f"✅ PUT /playlists/{playlist_id}: PASSED")
                    else:
                        self.log("❌ PUT /playlists/{id}: FAILED - Update not reflected")
                else:
                    self.log(f"❌ PUT /playlists/{playlist_id}: FAILED - Status {response.status_code}")
            except Exception as e:
                self.log(f"❌ PUT /playlists/{{id}}: FAILED - {str(e)}")
                
        # 7. DELETE /api/playlists/{id} - delete playlist (keep one for other tests)
        if len(self.created_playlists) > 1:
            try:
                playlist_id = self.created_playlists[-1]['_id']  # Delete the last one, use _id field
                response = self.session.delete(f"{self.base_url}/playlists/{playlist_id}")
                if response.status_code == 200:
                    result = response.json()
                    if 'message' in result:
                        results["delete_playlist"] = True
                        self.log(f"✅ DELETE /playlists/{playlist_id}: PASSED")
                        self.created_playlists.pop()  # Remove from our list
                    else:
                        self.log("❌ DELETE /playlists/{id}: FAILED - Invalid response")
                else:
                    self.log(f"❌ DELETE /playlists/{playlist_id}: FAILED - Status {response.status_code}")
            except Exception as e:
                self.log(f"❌ DELETE /playlists/{{id}}: FAILED - {str(e)}")
        else:
            # Create another playlist just to test deletion
            try:
                playlist_data = {"name": "Lista para Deletar", "description": "Será deletada"}
                response = self.session.post(f"{self.base_url}/playlists", json=playlist_data)
                if response.status_code == 200:
                    playlist = response.json()
                    playlist_id = playlist['_id']  # Use _id field
                    
                    # Now delete it
                    response = self.session.delete(f"{self.base_url}/playlists/{playlist_id}")
                    if response.status_code == 200:
                        results["delete_playlist"] = True
                        self.log(f"✅ DELETE /playlists/{playlist_id}: PASSED")
                    else:
                        self.log(f"❌ DELETE /playlists/{playlist_id}: FAILED - Status {response.status_code}")
            except Exception as e:
                self.log(f"❌ DELETE /playlists/{{id}}: FAILED - {str(e)}")
                
        return results
        
    def test_albums_artists_api(self) -> Dict[str, Any]:
        """Test Albums & Artists API"""
        results = {
            "get_albums": False,
            "get_artists": False
        }
        
        self.log("=== TESTING ALBUMS & ARTISTS API ===")
        
        # 1. GET /api/albums - verify auto-generated albums
        try:
            response = self.session.get(f"{self.base_url}/albums")
            if response.status_code == 200:
                albums = response.json()
                if isinstance(albums, list):
                    results["get_albums"] = True
                    self.log(f"✅ GET /albums: PASSED - Found {len(albums)} albums")
                else:
                    self.log("❌ GET /albums: FAILED - Response is not a list")
            else:
                self.log(f"❌ GET /albums: FAILED - Status {response.status_code}")
        except Exception as e:
            self.log(f"❌ GET /albums: FAILED - {str(e)}")
            
        # 2. GET /api/artists - verify auto-generated artists
        try:
            response = self.session.get(f"{self.base_url}/artists")
            if response.status_code == 200:
                artists = response.json()
                if isinstance(artists, list):
                    results["get_artists"] = True
                    self.log(f"✅ GET /artists: PASSED - Found {len(artists)} artists")
                else:
                    self.log("❌ GET /artists: FAILED - Response is not a list")
            else:
                self.log(f"❌ GET /artists: FAILED - Status {response.status_code}")
        except Exception as e:
            self.log(f"❌ GET /artists: FAILED - {str(e)}")
            
        return results
        
    def test_search_api(self) -> Dict[str, Any]:
        """Test Search API"""
        results = {
            "search_functionality": False
        }
        
        self.log("=== TESTING SEARCH API ===")
        
        # GET /api/search?q=teste - search functionality
        try:
            response = self.session.get(f"{self.base_url}/search", params={"q": "teste"})
            if response.status_code == 200:
                search_results = response.json()
                expected_keys = ["songs", "playlists", "albums", "artists"]
                if all(key in search_results for key in expected_keys):
                    results["search_functionality"] = True
                    self.log(f"✅ GET /search?q=teste: PASSED")
                    self.log(f"   - Songs: {len(search_results['songs'])}")
                    self.log(f"   - Playlists: {len(search_results['playlists'])}")
                    self.log(f"   - Albums: {len(search_results['albums'])}")
                    self.log(f"   - Artists: {len(search_results['artists'])}")
                else:
                    self.log("❌ GET /search: FAILED - Missing expected keys in response")
            else:
                self.log(f"❌ GET /search: FAILED - Status {response.status_code}")
        except Exception as e:
            self.log(f"❌ GET /search: FAILED - {str(e)}")
            
        return results
        
    def test_error_handling(self) -> Dict[str, Any]:
        """Test error handling for invalid requests"""
        results = {
            "invalid_song_id": False,
            "invalid_playlist_id": False,
            "missing_audio_file": False
        }
        
        self.log("=== TESTING ERROR HANDLING ===")
        
        # Test invalid song ID (use valid ObjectId format but non-existent)
        try:
            from bson import ObjectId
            fake_song_id = str(ObjectId())
            response = self.session.get(f"{self.base_url}/songs/{fake_song_id}")
            if response.status_code == 404:
                results["invalid_song_id"] = True
                self.log("✅ Invalid Song ID: PASSED - Returns 404")
            else:
                self.log(f"❌ Invalid Song ID: FAILED - Status {response.status_code}")
        except Exception as e:
            self.log(f"❌ Invalid Song ID: FAILED - {str(e)}")
            
        # Test invalid playlist ID (use valid ObjectId format but non-existent)
        try:
            from bson import ObjectId
            fake_playlist_id = str(ObjectId())
            response = self.session.get(f"{self.base_url}/playlists/{fake_playlist_id}")
            if response.status_code == 404:
                results["invalid_playlist_id"] = True
                self.log("✅ Invalid Playlist ID: PASSED - Returns 404")
            else:
                self.log(f"❌ Invalid Playlist ID: FAILED - Status {response.status_code}")
        except Exception as e:
            self.log(f"❌ Invalid Playlist ID: FAILED - {str(e)}")
            
        # Test missing audio file
        try:
            response = self.session.get(f"{self.base_url}/audio/nonexistent_file.mp3")
            if response.status_code == 404:
                results["missing_audio_file"] = True
                self.log("✅ Missing Audio File: PASSED - Returns 404")
            else:
                self.log(f"❌ Missing Audio File: FAILED - Status {response.status_code}")
        except Exception as e:
            self.log(f"❌ Missing Audio File: FAILED - {str(e)}")
            
        return results
        
    def run_all_tests(self) -> Dict[str, Any]:
        """Run all tests and return comprehensive results"""
        self.log("🚀 STARTING COMPREHENSIVE BACKEND TESTING")
        self.log(f"Backend URL: {self.base_url}")
        
        all_results = {}
        
        # Test API health first
        if not self.test_api_health():
            self.log("❌ API is not responding. Aborting tests.")
            return {"error": "API not responding"}
            
        # Run all test suites
        all_results["songs"] = self.test_songs_api()
        all_results["playlists"] = self.test_playlists_api()
        all_results["albums_artists"] = self.test_albums_artists_api()
        all_results["search"] = self.test_search_api()
        all_results["error_handling"] = self.test_error_handling()
        
        # Calculate overall statistics
        total_tests = sum(len(suite) for suite in all_results.values())
        passed_tests = sum(sum(suite.values()) for suite in all_results.values())
        
        self.log("=" * 60)
        self.log("🏁 TESTING COMPLETE")
        self.log(f"📊 OVERALL RESULTS: {passed_tests}/{total_tests} tests passed")
        self.log(f"✅ Success Rate: {(passed_tests/total_tests)*100:.1f}%")
        
        return {
            "results": all_results,
            "summary": {
                "total_tests": total_tests,
                "passed_tests": passed_tests,
                "success_rate": (passed_tests/total_tests)*100
            }
        }

def main():
    """Main function to run the tests"""
    tester = SpotifyCloneAPITester()
    results = tester.run_all_tests()
    
    # Print detailed results
    if "error" not in results:
        print("\n" + "="*60)
        print("DETAILED TEST RESULTS:")
        print("="*60)
        
        for suite_name, suite_results in results["results"].items():
            print(f"\n{suite_name.upper()}:")
            for test_name, passed in suite_results.items():
                status = "✅ PASS" if passed else "❌ FAIL"
                print(f"  {test_name}: {status}")
                
        print(f"\nOVERALL: {results['summary']['passed_tests']}/{results['summary']['total_tests']} tests passed")
        print(f"SUCCESS RATE: {results['summary']['success_rate']:.1f}%")
    
    return results

if __name__ == "__main__":
    main()
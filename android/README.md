# Spotifree — Android (offline music player)

App Android nativa (Kotlin + Jetpack Compose) que transforma os MP3s guardados no teu telemóvel
numa biblioteca ao estilo Spotify. Toda a reprodução e navegação funcionam **100% offline**; a
internet só é usada, quando disponível, para melhorar automaticamente o artista/álbum/capa das
músicas cujo nome do ficheiro é a única pista que temos.

## Como funciona

1. **Scanner local** (`data/scanner/MediaStoreScanner.kt`) — lê todos os ficheiros de áudio via
   `MediaStore`, sem precisar de percorrer pastas manualmente.
2. **Deteção de metadados fracos** — se as tags ID3 do ficheiro estiverem vazias ou forem só o
   nome do ficheiro (comum em rips e downloads), a app usa o
   `data/scanner/FilenameParser.kt` para tentar extrair artista/título/álbum a partir de padrões
   comuns (`Artista - Título.mp3`, `01 - Artista - Álbum - Título.mp3`, nomes de pastas, etc.).
3. **Enriquecimento online opcional** (`data/metadata/MetadataEnrichmentWorker.kt`) — em segundo
   plano, só quando há rede (`WorkManager` + `NetworkType.CONNECTED`), a app pesquisa cada música
   sem tags fiáveis na **iTunes Search API** (gratuita, sem chave de API) para obter o
   artista/álbum corretos e uma capa em alta resolução, que fica guardada localmente.
4. **Base de dados local** (Room, `data/local/`) — guarda tudo: músicas, playlists, favoritos,
   histórico. É a única fonte de dados da UI, por isso a app funciona por completo sem rede depois
   do primeiro scan.
5. **Reprodução** (`playback/`) — `Media3`/`ExoPlayer` com `MediaSessionService`, com controlo a
   partir da notificação e do ecrã de bloqueio, tal como o Spotify.
6. **UI** (`ui/`) — Jetpack Compose, tema escuro estilo Spotify (verde `#1ED760` sobre preto
   `#121212`), com Início, Procurar, Biblioteca (Músicas/Playlists/Álbuns/Artistas) e ecrã "A
   tocar".

## Permissões pedidas

| Permissão | Porquê |
|---|---|
| `READ_MEDIA_AUDIO` (Android 13+) / `READ_EXTERNAL_STORAGE` (≤12) | Ler os MP3 do telemóvel |
| `POST_NOTIFICATIONS` (Android 13+) | Mostrar os controlos de reprodução na notificação |
| `FOREGROUND_SERVICE`, `FOREGROUND_SERVICE_MEDIA_PLAYBACK`, `WAKE_LOCK` | Tocar em segundo plano |
| `INTERNET`, `ACCESS_NETWORK_STATE` | Só para o enriquecimento opcional de metadados/capas |

Nenhuma conta, login ou servidor próprio é necessário — é uma biblioteca pessoal e local.

## Como compilar

Este projeto foi criado à mão (sem Android Studio disponível neste ambiente), por isso **ainda
não foi compilado/testado num dispositivo real**. Para o correr:

1. Abre a pasta `android/` no Android Studio (Koala ou mais recente).
2. Deixa o Android Studio sincronizar o Gradle (vai criar o `local.properties` com o caminho do
   SDK automaticamente).
3. Liga um telemóvel Android 8.0+ (ou usa um emulador com alguns MP3 copiados para
   `Music/`) e corre a app (`Run ▶`).
4. Na primeira abertura, aceita o pedido de acesso à música — a app faz logo o primeiro scan.

Se preferires linha de comandos, com o Android SDK instalado e `ANDROID_HOME` definido:

```bash
cd android
./gradlew assembleDebug   # gera o gradlew wrapper via Android Studio se ainda não existir
```

## Próximos passos sugeridos

- Testar num telemóvel real com uma biblioteca grande para afinar o desempenho do scan inicial
  (a extração de capas embutidas por ficheiro pode ser lenta em milhares de músicas).
- Adicionar suporte a outros formatos além de `.mp3` (FLAC, M4A) — o scanner já não está limitado
  ao MP3 (usa o filtro `IS_MUSIC` do MediaStore), só falta validar a reprodução com o ExoPlayer.
- Reordenar músicas dentro de uma playlist (drag & drop).
- Fila de reprodução editável a partir do ecrã "A tocar".

# Spotifree (Local PC Edition)

Reprodutor de música pessoal para correr **apenas no teu PC** (`127.0.0.1`), sem necessidade de contas, nuvem ou base de dados externa.

## Funcionalidades
- **MP3 Pessoais**: Carrega ficheiros `.mp3` por arrastar-e-largar (drag & drop) ou importa uma pasta inteira do teu computador.
- **Extração Automática**: Lê título, artista, álbum, duração e capa embutida (ID3) automaticamente.
- **Listas de Reprodução Fáceis**: Cria listas, adiciona várias músicas de uma só vez, carrega MP3s diretamente para uma lista, ou usa o menu `...` em qualquer música.
- **Edição e Organização**: Edita título/artista/álbum de qualquer música, marca favoritos, pesquisa instantânea, modo aleatório (shuffle) e repetição.
- **100% Local e Seguro**: Base de dados SQLite local (`backend/data/spotifree.db`), servidor ligado apenas a `127.0.0.1`, validação de ficheiros MP3, proteção contra path traversal e cabeçalhos de segurança HTTP.

---

## Como Executar no Teu PC

### Pré-requisitos
- **Python 3.10+**
- **Node.js 18+** (com `npm` ou `yarn`)

### 1. Arrancar o Backend (Terminal 1)
```bash
cd backend
python3 -m venv .venv
# Linux/macOS:
source .venv/bin/activate
# Windows (PowerShell):
# .venv\Scripts\Activate.ps1

pip install -r requirements.txt
python server.py
```
O backend fica disponível em `http://127.0.0.1:8000`.

### 2. Arrancar o Frontend (Terminal 2)
```bash
cd frontend
yarn install   # ou: npm install
yarn start     # ou: npm start
```
Abre `http://localhost:3000` no teu navegador.

### Atalho Rápido
- **Linux / macOS**: `./start_local.sh`
- **Windows**: `start_local.bat`

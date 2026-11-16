# The End of the World Tour

Jogo 3D de navegador (three.js r128), 100% estático: basta servir esta pasta.

## Rodar localmente
```
python3 -m http.server 8000
# abra http://localhost:8000
```

## Publicar no Cloudflare Pages
Painel do Cloudflare → Workers & Pages → Create → Pages → Connect to Git → escolha este repositório.
- Framework preset: None
- Build command: (vazio)
- Build output directory: `/`

Cada push na branch `main` publica uma nova versão.

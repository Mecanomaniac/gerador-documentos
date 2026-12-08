"""Gera assets/fonts/fontes.js: as fontes embutidas em base64.

Assim o PDF sai com as fontes certas mesmo abrindo o index.html direto do disco
(file://), onde o navegador bloqueia a leitura de arquivos .css e .woff externos.
Rode de novo só se trocar alguma fonte:  python ferramentas/gerar_fontes.py
"""
import base64
import pathlib

raiz = pathlib.Path(__file__).resolve().parent.parent / "assets" / "fonts"
fontes = [
    ("Cinzel", "cinzel.woff2", "woff2", "400 900"),
    ("Inter", "inter.woff2", "woff2", "100 900"),
    ("Great Vibes", "greatvibes.woff", "woff", "400"),
]
regras = []
for familia, arquivo, formato, peso in fontes:
    dados = base64.b64encode((raiz / arquivo).read_bytes()).decode()
    regras.append(
        "@font-face{font-family:'%s';font-style:normal;font-weight:%s;font-display:block;"
        "src:url(data:font/%s;base64,%s) format('%s');}" % (familia, peso, formato, dados, formato)
    )
js = (
    "// Gerado por ferramentas/gerar_fontes.py. Fontes sob a SIL Open Font License.\n"
    "(function(){var s=document.createElement('style');s.id='fontes-embutidas';s.textContent=%r;"
    "document.head.appendChild(s);})();\n" % "".join(regras)
)
(raiz / "fontes.js").write_text(js, encoding="utf-8")
print("ok", len(js) // 1024, "KB")

# Junta o jogo num arquivo só: gera o index.html do site. Uso: python3 fonte/montar.py
import base64,os,re
D=os.path.dirname(os.path.abspath(__file__))+'/'
h=open(D+'index.html').read();css=open(D+'style.css').read();ff=''
for fam,p,w,st in [('Barlow','barlow',400,'normal'),('Barlow','barlow',500,'normal'),('Barlow','barlow',700,'normal'),('Barlow Condensed','barlow-condensed',700,'normal'),('Barlow Condensed','barlow-condensed',800,'normal'),('Barlow Condensed','barlow-condensed',800,'italic')]:
    b=base64.b64encode(open(f'{D}fontes/{p}-latin-{w}-{st}.woff2','rb').read()).decode()
    ff+=f'@font-face{{font-family:"{fam}";font-weight:{w};font-style:{st};src:url(data:font/woff2;base64,{b}) format("woff2")}}\n'
h=re.sub(r'<link rel="stylesheet" href="https://fonts[^>]*>\n','',h);h=re.sub(r'<meta name="claude:search"[^>]*>\n','',h);h=re.sub(r'\s*<claude-share></claude-share>','',h)
h=h.replace('<link rel="stylesheet" href="style.css">','<style>\n'+ff+css+'</style>\n<script>window.NG_SOLTO = 1;</script>')
h=h.replace('<script src="wifi.js">','<script src="peerjs.min.js"></script><script src="wifi.js">')
h=re.sub(r'<script src="([\w.]+)"></script>',lambda m:'<script>\n'+open(D+m[1]).read().replace('</script','<\\/script')+'\n</script>',h)
assert 'src="' not in re.sub(r'<script>.*?</script>','',h,flags=re.S) and 'claude-share>' not in h
open(D+'../index.html','w').write(h);print(len(h))

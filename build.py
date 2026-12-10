"""Builds threestrandpartners.com.

Run:  python3 build.py

Page content lives in src/pages/<slug>.html (body only, with title/description/nav
comments at the top). This script wraps each page in the shared header, navigation
and footer below, and writes <slug>/index.html (src/pages/index.html becomes the
home page at the site root). Shared styles: css/site.css.
"""
import pathlib, re

ROOT = pathlib.Path(__file__).parent
SRC = ROOT / "src" / "pages"

NAV = [["pe-fund","PE Fund"],["pe-firm","PE Firm"],["portfolio-company","Portfolio Company"],["how-we-work","Approach"],["about","About"],["insights","Insights"]]

HEAD = "<!doctype html>\n<html lang=\"en\">\n<head>\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n<title>%%TITLE%%</title>\n<meta name=\"description\" content=\"%%DESC%%\">\n<meta property=\"og:type\" content=\"website\">\n<meta property=\"og:site_name\" content=\"3Strand Partners\">\n<meta property=\"og:title\" content=\"%%TITLE%%\">\n<meta property=\"og:description\" content=\"%%DESC%%\">\n<meta property=\"og:image\" content=\"https://threestrandpartners.com/img/share-card.png\">\n<meta property=\"og:image:width\" content=\"1200\">\n<meta property=\"og:image:height\" content=\"627\">\n<meta property=\"og:image:alt\" content=\"3strand: Finance expertise from inside private equity\">\n<meta name=\"twitter:card\" content=\"summary_large_image\">\n<link rel=\"icon\" type=\"image/svg+xml\" href=\"%%ROOT%%img/3strand-icon.svg\">\n<link rel=\"preconnect\" href=\"https://fonts.googleapis.com\">\n<link rel=\"preconnect\" href=\"https://fonts.gstatic.com\" crossorigin>\n<link href=\"https://fonts.googleapis.com/css2?family=Schibsted+Grotesk:wght@400;500;600;700;800&display=swap\" rel=\"stylesheet\">\n<link rel=\"stylesheet\" href=\"%%ROOT%%css/site.css\">\n<!-- Google Analytics 4: loads only on the live domain -->\n<script>(function(){var h=location.hostname;if(h!=='threestrandpartners.com'&&h!=='www.threestrandpartners.com')return;var s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id=G-DKPQN6VM2L';document.head.appendChild(s);window.dataLayer=window.dataLayer||[];window.gtag=function(){dataLayer.push(arguments);};gtag('js',new Date());gtag('config','G-DKPQN6VM2L');})();</script>\n</head>\n<body>\n<header class=\"site-header\">\n<div class=\"site-nav\">\n<a class=\"brand\" href=\"%%ROOT%%index.html\" aria-label=\"3Strand Partners home\"><svg viewBox=\"0 0 57 36\" aria-hidden=\"true\"><polygon points=\"12,0 25,0 13,36 0,36\" fill=\"#EEEAE3\"></polygon><polygon points=\"28,0 41,0 29,36 16,36\" fill=\"#EEEAE3\"></polygon><polygon points=\"44,0 57,0 45,36 32,36\" fill=\"#B03A3A\"></polygon></svg><span>3strand</span></a>\n<button class=\"nav-toggle\" type=\"button\" aria-expanded=\"false\" aria-controls=\"site-menu\"><svg class=\"ico-menu\" width=\"24\" height=\"19\" viewBox=\"0 0 24 19\" aria-hidden=\"true\" shape-rendering=\"crispEdges\"><rect y=\"0\" width=\"24\" height=\"3\"/><rect y=\"8\" width=\"24\" height=\"3\"/><rect y=\"16\" width=\"24\" height=\"3\"/></svg><svg class=\"ico-close\" width=\"18\" height=\"18\" viewBox=\"0 0 18 18\" aria-hidden=\"true\"><path d=\"M1.5 1.5L16.5 16.5M16.5 1.5L1.5 16.5\" stroke-width=\"2.75\" stroke-linecap=\"square\"/></svg><span class=\"sr\">Menu</span></button>\n<nav id=\"site-menu\" class=\"menu\" aria-label=\"Main\">\n%%NAVLINKS%%\n<a class=\"cta\" href=\"%%ROOT%%contact/index.html\">Contact us</a>\n</nav>\n</div>\n</header>\n<main class=\"content\">\n"

FOOT = "</main>\n<footer class=\"site-footer\">\n<div class=\"wrap\">\n<div class=\"foot-brand\"><svg viewBox=\"0 0 57 36\" aria-hidden=\"true\"><polygon points=\"12,0 25,0 13,36 0,36\" fill=\"#EEEAE3\"></polygon><polygon points=\"28,0 41,0 29,36 16,36\" fill=\"#EEEAE3\"></polygon><polygon points=\"44,0 57,0 45,36 32,36\" fill=\"#B03A3A\"></polygon></svg><span>3strand</span></div>\n<div class=\"foot-cols\">\n<span>3Strand Partners · Finance expertise from inside private equity</span>\n<span class=\"addr\">2963 N Fulton Dr NE, Atlanta, GA 30305</span>\n<span><a href=\"%%ROOT%%press/index.html\">Press</a></span>\n</div>\n<p class=\"legal\">3Strand Partners provides finance and accounting services. We do not provide legal, tax, audit, or investment advice, and we are not affiliated with the SEC or any regulator.</p>\n</div>\n</footer>\n<script>\n(function(){var h=document.querySelector('.site-header'),b=document.querySelector('.nav-toggle');b.addEventListener('click',function(){var o=h.classList.toggle('open');b.setAttribute('aria-expanded',o?'true':'false');});})();\n(function(){var s=document.querySelector('.ico-menu');if(!s)return;var r=s.querySelectorAll('rect');function snap(){var d=window.devicePixelRatio||1,t=Math.max(1,Math.round(3*d))/d,g=Math.round(8*d)/d,h=2*g+t;for(var i=0;i<r.length;i++){r[i].setAttribute('y',i*g);r[i].setAttribute('height',t);}s.setAttribute('height',h);s.setAttribute('viewBox','0 0 24 '+h);}snap();window.addEventListener('resize',snap);})();\n</script>\n</body>\n</html>\n"


def nav_links(key, root):
    out = []
    for slug, label in NAV:
        cur = ' aria-current="page"' if slug == key else ""
        out.append(f'<a href="{root}{slug}/index.html"{cur}>{label}</a>')
    return "\n".join(out)


def meta(text, name):
    m = re.search(r"<!-- " + name + r": (.*?) -->", text)
    return m.group(1) if m else ""


def build():
    built = []
    for src in sorted(SRC.glob("*.html")):
        text = src.read_text(encoding="utf-8")
        slug = src.stem
        key = meta(text, "nav") or slug
        root = "" if slug == "index" else "../"
        body = re.sub(r"\A(\s*<!--.*?-->\s*)+", "", text, flags=re.S)
        page = (HEAD.replace("%%TITLE%%", meta(text, "title"))
                    .replace("%%DESC%%", meta(text, "description"))
                    .replace("%%NAVLINKS%%", nav_links(key, root))
                    .replace("%%ROOT%%", root)
                + body
                + FOOT.replace("%%ROOT%%", root))
        out = ROOT / "index.html" if slug == "index" else ROOT / slug / "index.html"
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(page, encoding="utf-8")
        built.append(str(out.relative_to(ROOT)))
    print("built:", ", ".join(built))


if __name__ == "__main__":
    build()

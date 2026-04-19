import asyncio
import base64
import logging
import re
import tempfile
from pathlib import Path

logger = logging.getLogger(__name__)

# Languages natively supported by the listings package (lowercase keys for matching)
_LISTINGS_LANGUAGES: set[str] = {
    "abap", "acsl", "ada", "algol", "ant", "assembler", "awk", "bash", "basic",
    "c", "c++", "caml", "clean", "cobol", "comal", "csh", "delphi", "eiffel",
    "erlang", "euphoria", "fortran", "gcl", "gnuplot", "haskell", "html", "idl",
    "inform", "java", "jvmis", "ksh", "lingo", "lisp", "logo", "make",
    "mathematica", "matlab", "mercury", "metapost", "miranda", "mizar", "ml",
    "modula-2", "mupac", "nastran", "oberon-2", "ocl", "octave", "pascal",
    "perl", "php", "pl/i", "plasm", "postscript", "pov", "prolog", "promela",
    "pstricks", "python", "r", "reduce", "rexx", "rsl", "ruby", "s", "sas",
    "scilab", "sh", "shelxl", "simula", "sql", "tcl", "tex", "vbscript",
    "verilog", "vhdl", "vrml", "xml", "xslt",
}

# Map common model-generated names to listings-supported equivalents
_LANGUAGE_ALIASES: dict[str, str] = {
    "ocaml": "Caml",
    "caml": "Caml",
    "c++": "C++",
    "cpp": "C++",
    "c#": "",          # not supported — strip
    "csharp": "",
    "javascript": "",  # not supported — strip
    "js": "",
    "typescript": "",
    "ts": "",
    "go": "",          # not supported — strip
    "golang": "",
    "rust": "",        # not supported — strip
    "kotlin": "",
    "scala": "",
    "swift": "",
}


def _sanitize_listings_languages(latex: str) -> str:
    """Replace unsupported lstlistings language= values to avoid fatal errors."""
    def replace(m: re.Match) -> str:
        raw = m.group(1).strip()
        lower = raw.lower()
        if lower in _LANGUAGE_ALIASES:
            replacement = _LANGUAGE_ALIASES[lower]
            return f"language={replacement}" if replacement else ""
        if lower in _LISTINGS_LANGUAGES:
            return m.group(0)
        logger.debug("listings: stripping unsupported language %r", raw)
        return ""
    return re.sub(r"language=([^\],\s]+)", replace, latex)

_TEMPLATES_DIR = Path(__file__).parent.parent.parent.parent / "templates"

_DEFAULT_PREAMBLE = r"""\documentclass{article}
\usepackage{amsmath,amssymb,amsthm}
\usepackage{listings}
\usepackage{hyperref}
\usepackage[utf8]{inputenc}
\usepackage[T1]{fontenc}
\lstset{basicstyle=\ttfamily\small,breaklines=true}
"""


def _build_full_latex(body: str, template_name: str | None) -> str:
    if template_name:
        try:
            path = (_TEMPLATES_DIR / f"{template_name}.tex").resolve()
            path.relative_to(_TEMPLATES_DIR.resolve())
            if path.is_file():
                content = path.read_text(encoding="utf-8")
                idx = content.find(r"\begin{document}")
                if idx != -1:
                    preamble = content[: idx + len(r"\begin{document}")]
                    return preamble + "\n" + body + "\n\\end{document}\n"
        except ValueError:
            pass

    return _DEFAULT_PREAMBLE + "\\begin{document}\n" + body + "\n\\end{document}\n"


async def render_pdf(body: str, template_name: str | None) -> tuple[str, None] | tuple[None, str]:
    """Render LaTeX body to PDF. Returns (base64_pdf, None) on success or (None, error_msg) on failure."""
    latex = _sanitize_listings_languages(_build_full_latex(body, template_name))

    with tempfile.TemporaryDirectory() as tmpdir:
        tex_path = Path(tmpdir) / "editorial.tex"
        tex_path.write_text(latex, encoding="utf-8")

        try:
            proc = await asyncio.create_subprocess_exec(
                "pdflatex",
                "-interaction=nonstopmode",
                "-halt-on-error",
                str(tex_path),
                cwd=tmpdir,
                stdout=asyncio.subprocess.PIPE,
                stderr=asyncio.subprocess.PIPE,
            )
            stdout, stderr = await asyncio.wait_for(proc.communicate(), timeout=60)
        except asyncio.TimeoutError:
            logger.warning("pdflatex timed out")
            return None, "pdflatex timed out after 60 seconds"
        except Exception as e:
            logger.warning("pdflatex failed to start: %s", e)
            return None, f"pdflatex failed to start: {e}"

        pdf_path = Path(tmpdir) / "editorial.pdf"
        if not pdf_path.is_file():
            combined = (stdout.decode(errors="replace") + stderr.decode(errors="replace")).strip()
            lines = combined.splitlines()
            relevant = [l for l in lines if l.startswith("!") or "Error" in l or "error" in l]
            snippet = "\n".join(relevant[:20]) if relevant else "\n".join(lines[-30:])
            logger.warning("pdflatex produced no PDF.\nInput LaTeX:\n%s\nOutput:\n%s", latex, snippet)
            return None, snippet or "pdflatex produced no output"

        return base64.b64encode(pdf_path.read_bytes()).decode(), None

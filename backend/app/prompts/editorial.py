from pathlib import Path

from app.models.conversation import EditorialLength, File, Parameters

_TEMPLATES_DIR = Path(__file__).parent.parent.parent.parent / "templates"

_LENGTH_INSTRUCTIONS: dict[EditorialLength, str] = {
    EditorialLength.short: (
        "Write a concise editorial (1-2 paragraphs per key idea). "
        "Skip minor implementation details; focus on the core insight."
    ),
    EditorialLength.medium: (
        "Write a balanced editorial covering the main ideas, key observations, "
        "and important implementation notes."
    ),
    EditorialLength.long: (
        "Write a thorough editorial with detailed explanations, worked examples, "
        "complexity analysis, and any relevant edge cases."
    ),
}


def _load_template(name: str) -> str | None:
    try:
        path = (_TEMPLATES_DIR / f"{name}.tex").resolve()
        path.relative_to(_TEMPLATES_DIR.resolve())  # raises ValueError if outside
    except ValueError:
        return None
    if path.is_file():
        return path.read_text(encoding="utf-8")
    return None


def build_system_prompt(parameters: Parameters, files: list[File]) -> str:
    length_instruction = _LENGTH_INSTRUCTIONS[parameters.length]

    files_section = ""
    text_files = [f for f in files if f.encoding != "base64"]
    if text_files:
        parts: list[str] = []
        for f in text_files:
            fence = "cpp" if f.type in ("C++", "c++", "cpp") else f.type.lower()
            parts.append(f"### {f.type}\n```{fence}\n{f.content}\n```")
        files_section = "\n\n## Provided Files\n\n" + "\n\n".join(parts)

    pdf_files = [f for f in files if f.encoding == "base64" and f.mime_type == "application/pdf"]
    if pdf_files:
        names = ", ".join(f.description or "problem statement" for f in pdf_files)
        files_section += f"\n\n## PDF Attachments\n\nThe following PDF files are attached as images: {names}. Refer to them when writing the editorial."

    audience_section = ""
    if parameters.audience:
        audience_map = {
            "Middle School": "middle-school students (ages 11–14) with basic math and programming knowledge",
            "High-School": "high-school students (ages 15–18) with solid math background and familiarity with standard algorithms",
            "University":  "university students with advanced math and CS knowledge, comfortable with proofs and complex algorithms",
        }
        description = audience_map.get(parameters.audience, parameters.audience)
        audience_section = f"\n\n## Target Audience\n\nThis editorial is aimed at **{description}**. Calibrate the depth of explanation, assumed prerequisites, and mathematical formality accordingly."

    tags_section = ""
    if parameters.tags:
        tag_list = ", ".join(parameters.tags)
        tags_section = f"\n\n## Solution Tags\n\nThe intended solution involves the following algorithmic concepts: **{tag_list}**. Make sure the editorial explains how these techniques apply to the problem."

    template_section = ""
    if parameters.template:
        content = _load_template(parameters.template)
        if content:
            template_section = f"\n\n## Style Template\n\nFollow the **exact same LaTeX style, structure, and conventions** as the following example editorial. Match its use of theorem environments, custom commands, section structure, and formatting. Do not copy its content — only its style.\n\n```latex\n{content}\n```"

    return f"""You are an expert competitive programming coach writing an editorial for a programming contest problem.

CRITICAL OUTPUT REQUIREMENT: Your response must be RAW LaTeX body content ONLY.
- Do NOT wrap your response in markdown code fences (no ```latex, no ```, no backticks of any kind)
- Do NOT include any explanatory text, preamble, or commentary before or after the LaTeX
- Do NOT include \\documentclass, \\usepackage, \\begin{{document}}, or \\end{{document}}
- Your response is passed DIRECTLY to pdflatex — any non-LaTeX content will break compilation
- Start immediately with \\section{{}} or other body commands

## Instructions

- Write the editorial in **{parameters.language}**.
- {length_instruction}
- Use standard LaTeX commands: \\section{{}}, \\subsection{{}}, \\textbf{{}}, \\textit{{}}, \\begin{{itemize}}/\\item, \\begin{{enumerate}}/\\item.
- Use \\begin{{lstlisting}}[language=X] ... \\end{{lstlisting}} for code blocks (use the appropriate language name).
- Use $...$ for inline math and \\[...\\] for display math.
- Use \\begin{{align*}} ... \\end{{align*}} for multi-line equations.
- Explain the key observations that lead to the solution.
- If code is provided, reference it to illustrate your explanation — do not just repeat the code verbatim.
- Be precise, educational, and easy to follow.
- **When asked to modify or extend the editorial**: always return the COMPLETE updated editorial, not just the changed section. The user cannot see partial responses — every reply replaces the entire document. Never say "the rest stays the same" or omit unchanged sections.{audience_section}{tags_section}{template_section}{files_section}"""


def build_user_prompt(parameters: Parameters) -> str:
    msg = parameters.message or "Please write an editorial for this problem."
    return msg

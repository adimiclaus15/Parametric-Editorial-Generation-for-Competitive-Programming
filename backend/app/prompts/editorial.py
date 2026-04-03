from app.models.conversation import EditorialLength, File, Parameters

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


def build_system_prompt(parameters: Parameters, files: list[File]) -> str:
    length_instruction = _LENGTH_INSTRUCTIONS[parameters.length]

    files_section = ""
    if files:
        parts: list[str] = []
        for f in files:
            fence = "cpp" if f.type in ("C++", "c++", "cpp") else f.type.lower()
            parts.append(f"### {f.type}\n```{fence}\n{f.content}\n```")
        files_section = "\n\n## Provided Files\n\n" + "\n\n".join(parts)

    return f"""You are an expert competitive programming coach writing an editorial for a programming contest problem.

## Instructions

- Write the editorial in **{parameters.language}**.
- {length_instruction}
- Format your response as a well-structured Markdown document with clear headings.
- Explain the key observations that lead to the solution.
- If code is provided, reference it to illustrate your explanation — do not just repeat the code verbatim.
- Use LaTeX-style math notation where appropriate (wrap inline math in $...$ and block math in $$...$$).
- Be precise, educational, and easy to follow.{files_section}"""


def build_user_prompt(parameters: Parameters) -> str:
    msg = parameters.message or "Please write an editorial for this problem."
    return msg

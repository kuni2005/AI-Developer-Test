#!/usr/bin/env python3
"""
PreToolUse security hook — intercepts Write and Edit tool calls.

Blocks:
  1. Writes whose file_path resolves outside target-app/
  2. Content that contains credential patterns (Google keys, JWTs,
     service account JSON, variable assignments/console.logs with
     key/token/secret/password names)

Exit codes:
  0 → allow
  2 → hard block (message printed to stdout is shown to the user)
"""

import json
import os
import re
import sys

TARGET_DIR = os.path.realpath(
    os.path.join(os.path.dirname(__file__), '..', '..')
)  # resolves to …/target-app

SECRET_PATTERNS: list[tuple[str, str]] = [
    # Google API key
    (r'AIza[0-9A-Za-z_\-]{35}', 'Google API key (AIza...)'),
    # JWT — three base64url segments
    (r'eyJ[A-Za-z0-9_\-]+\.[A-Za-z0-9_\-]+\.[A-Za-z0-9_\-]+', 'JWT token (eyJ...)'),
    # Service account JSON markers
    (r'"private_key"\s*:\s*"-----BEGIN', 'service account JSON — private_key field'),
    (r'"type"\s*:\s*"service_account"', 'service account JSON — type field'),
    # Variable assignment: name contains key/token/secret/password, value is a non-trivial string
    (
        r'\b\w*(?:key|token|secret|password)\w*\s*(?:=|:)\s*["\'][^"\']{6,}["\']',
        'credential assignment (variable name contains key/token/secret/password)',
    ),
    # console.log with credential variable name in its arguments
    (
        r'console\.log\s*\([^)]*\b(?:key|token|secret|password)\b[^)]*\)',
        'credential name in console.log',
    ),
]


def block(message: str) -> None:
    print(message, flush=True)
    sys.exit(2)


def check_path(file_path: str) -> None:
    abs_path = os.path.realpath(os.path.abspath(file_path))
    if not (abs_path == TARGET_DIR or abs_path.startswith(TARGET_DIR + os.sep)):
        block(
            f'[security-hook] BLOCKED — write outside target-app/ is not allowed.\n'
            f'  Attempted path : {file_path}\n'
            f'  Allowed root   : {TARGET_DIR}/'
        )


def check_secrets(content: str) -> None:
    if not content:
        return

    lines = content.splitlines()
    findings: list[tuple[int, str, str]] = []

    for line_no, line in enumerate(lines, start=1):
        for pattern, label in SECRET_PATTERNS:
            if re.search(pattern, line, re.IGNORECASE):
                findings.append((line_no, label, line.strip()[:120]))
                break  # one finding per line is enough

    if findings:
        parts = ['[security-hook] BLOCKED — credential pattern detected in content:']
        for line_no, label, snippet in findings:
            parts.append(f'  Line {line_no}: {label}')
            parts.append(f'    {snippet}')
        block('\n'.join(parts))


def main() -> None:
    try:
        data = json.load(sys.stdin)
    except (json.JSONDecodeError, ValueError):
        sys.exit(0)

    tool_name = data.get('tool_name', '')
    if tool_name not in ('Write', 'Edit'):
        sys.exit(0)

    tool_input = data.get('tool_input', {})
    file_path = tool_input.get('file_path', '')

    if not file_path:
        sys.exit(0)

    check_path(file_path)

    if tool_name == 'Write':
        content = tool_input.get('content', '')
    else:  # Edit
        content = tool_input.get('new_string', '')

    check_secrets(content)
    sys.exit(0)


if __name__ == '__main__':
    main()

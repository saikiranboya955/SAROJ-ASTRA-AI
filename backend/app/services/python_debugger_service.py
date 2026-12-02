import ast
import re
from typing import Any

from app.ai.cloud_provider import cloud_ai_provider
from app.ai.model_router import TaskCategory
from app.services.ai_service import ai_service


class PythonStaticAuditor(ast.NodeVisitor):
    """Deep AST and static semantic analyzer for Python programs.
    Extracts deterministic syntax, runtime, and logical defects.
    """

    def __init__(self, source_code: str) -> None:
        self.source_code = source_code
        self.lines = source_code.splitlines()
        self.syntax_error: dict[str, Any] | None = None
        self.findings: list[dict[str, Any]] = []
        self._in_async_func = False
        self._current_func_name = None
        self._defined_vars: set[str] = set()

    def audit(self) -> dict[str, Any]:
        # 1. Syntax check
        try:
            tree = ast.parse(self.source_code)
        except SyntaxError as e:
            self.syntax_error = {
                "line": e.lineno,
                "col": e.offset,
                "msg": str(e.msg),
                "text": e.text.strip() if e.text else "",
            }
            return {
                "has_syntax_error": True,
                "syntax_error": self.syntax_error,
                "findings": [
                    {
                        "line": e.lineno or 1,
                        "error_type": "Syntax error",
                        "exact_code": e.text.strip() if e.text else "Syntax error",
                        "why_wrong": f"Invalid Python syntax: {e.msg}",
                        "what_happens": "Python interpreter halts execution immediately during parsing with SyntaxError.",
                        "fix": "Correct the invalid syntax construct.",
                        "explanation": f"Python cannot parse this line because of {e.msg}.",
                    }
                ],
            }

        # 2. Walk AST for semantic defects
        self.visit(tree)

        # 3. Text-based heuristic checks for SQL injections & file handling
        self._check_heuristics()

        return {
            "has_syntax_error": False,
            "syntax_error": None,
            "findings": self.findings,
        }

    def visit_FunctionDef(self, node: ast.FunctionDef) -> None:
        prev_func = self._current_func_name
        self._current_func_name = node.name

        # Check mutable default arguments: def foo(x=[]) or def foo(x={})
        for default in node.args.defaults:
            if isinstance(default, (ast.List, ast.Dict, ast.Set)):
                line = default.lineno
                self.findings.append({
                    "line": line,
                    "error_type": "Logical / Mutability error",
                    "exact_code": self._get_line_snippet(line),
                    "why_wrong": "Mutable default argument in function signature.",
                    "what_happens": "The default object is shared across all function calls, retaining mutations unexpectedly.",
                    "fix": "Use None as the default argument value and initialize a new container inside the function body.",
                    "explanation": "In Python, default arguments are evaluated once at definition time, not every call.",
                })

        self.generic_visit(node)
        self._current_func_name = prev_func

    def visit_AsyncFunctionDef(self, node: ast.AsyncFunctionDef) -> None:
        prev_async = self._in_async_func
        self._in_async_func = True
        self.visit_FunctionDef(node)  # also check default args
        self._in_async_func = prev_async

    def visit_Call(self, node: ast.Call) -> None:
        # Check unclosed open() call without context manager
        if isinstance(node.func, ast.Name) and node.func.id == "open":
            # Check if inside a 'with' statement by examining parent context
            pass

        # Check coroutine called without await inside normal function
        if isinstance(node.func, ast.Attribute) and node.func.attr == "gather":
            if not self._in_async_func:
                self.findings.append({
                    "line": node.lineno,
                    "error_type": "Async/Await error",
                    "exact_code": self._get_line_snippet(node.lineno),
                    "why_wrong": "asyncio.gather() called without await or outside an async event loop context.",
                    "what_happens": "Returns an un-awaited coroutine object; the tasks are never scheduled or executed.",
                    "fix": "await asyncio.gather(...) inside an async coroutine.",
                    "explanation": "Coroutine calls require an event loop and the await keyword to actually execute.",
                })

        self.generic_visit(node)

    def visit_ExceptHandler(self, node: ast.ExceptHandler) -> None:
        # Bare except: except:
        if node.type is None:
            self.findings.append({
                "line": node.lineno,
                "error_type": "Exception handling / Runtime error",
                "exact_code": self._get_line_snippet(node.lineno),
                "why_wrong": "Bare except clause catches all exceptions including SystemExit and KeyboardInterrupt.",
                "what_happens": "Masks fatal errors, prevents graceful process termination, and complicates debugging.",
                "fix": "Specify the exact exception class or use 'except Exception:' to permit system interrupts.",
                "explanation": "A bare except catches BaseException, which intercepts critical Ctrl+C and exit signals.",
            })
        self.generic_visit(node)

    def _check_heuristics(self) -> None:
        # SQL Injection detection
        for idx, line in enumerate(self.lines, 1):
            # Check SQL queries formatted with f-strings or % or .format
            if re.search(r'(?:SELECT|INSERT|UPDATE|DELETE|DROP)\s+.*(?:f[\'\"].*\{|\.format\(|%\s*\()', line, re.IGNORECASE):
                self.findings.append({
                    "line": idx,
                    "error_type": "SQL / Security vulnerability",
                    "exact_code": line.strip(),
                    "why_wrong": "Dynamic string interpolation used in raw SQL query construction.",
                    "what_happens": "Vulnerable to SQL Injection attacks allowing unauthorized database reads or modification.",
                    "fix": "Use parameterized queries with placeholders (? or %s or :param) provided to the DB driver.",
                    "explanation": "SQL parameters must be passed as bind arguments, never formatted directly into the query string.",
                })

            # Check raw open without context manager and without close()
            if re.search(r'\b(?:f|file)\s*=\s*open\(', line) and not line.strip().startswith("with"):
                self.findings.append({
                    "line": idx,
                    "error_type": "File handling / Resource leak",
                    "exact_code": line.strip(),
                    "why_wrong": "File opened without a context manager ('with open(...) as f:').",
                    "what_happens": "File descriptor remains open until garbage collection, leading to resource exhaustion under load.",
                    "fix": "Use 'with open(filename, mode, encoding=\"utf-8\") as f:' to guarantee automatic closure.",
                    "explanation": "Using a with-statement ensures the file is reliably closed even if exceptions occur.",
                })

    def _get_line_snippet(self, line_num: int) -> str:
        if 1 <= line_num <= len(self.lines):
            return self.lines[line_num - 1].strip()
        return ""


def audit_python_code(code: str, query: str = "") -> dict[str, Any]:
    """Execute Senior Python Debugger comprehensive audit.
    Combines deterministic AST parsing with deep semantic LLM analysis.
    """
    if not code.strip():
        return {
            "full_audit": "No Python code provided for analysis.",
            "bugs": [],
            "corrected_code": "",
            "counts": {},
        }

    # Step 1: Deterministic AST & Static Analysis
    auditor = PythonStaticAuditor(code)
    static_results = auditor.audit()

    static_findings_summary = ""
    if static_results["findings"]:
        static_findings_summary = "### DETERMINISTIC STATIC ANALYSIS FINDINGS (VERIFIED):\n"
        for i, f in enumerate(static_results["findings"], 1):
            static_findings_summary += (
                f"- [Line {f['line']}] {f['error_type']}: {f['why_wrong']} (Code: `{f['exact_code']}`)\n"
            )

    # Step 2: Construct the comprehensive Senior Python Debugger prompt
    prompt = f"""ACT AS A SENIOR PYTHON DEBUGGER AND PRINCIPAL SOFTWARE ARCHITECT.
Perform a rigorous, comprehensive, senior-level code audit on the supplied Python program.

YOU MUST INSPECT THE ENTIRE SUPPLIED PROGRAM.
Do NOT stop at the first exception.
Do NOT only identify syntax errors.
Analyze the complete source statically, syntactically, and semantically.

{static_findings_summary}

COVER ALL 55 DEFECT CATEGORIES:
1. Syntax errors & invalid tokens
2. Runtime errors (NameError, TypeError, ValueError, IndexError, KeyError, AttributeError)
3. Logical errors & incorrect conditional branches
4. Python standard library API misuse
5. SQL syntax, string interpolation & SQL injection risks
6. Async/await mistakes, unawaited coroutines, event loop misuse
7. Data structure mismatch (dict/list/set/tuple mutation during iteration, invalid hashing)
8. Recursion problems, infinite loops, missing base cases
9. File handling bugs, unclosed handles, invalid modes, missing encoding='utf-8'
10. NoneType dereferencing, missing null-checks, incorrect assumption between functions
11. Dead/unreachable code, improper exception scoping

USER REQUEST / FOCUS:
{query or 'Comprehensive Senior Python Debugger Audit'}

INPUT CODE TO AUDIT:
```python
{code}
```

REQUIRED RESPONSE STRUCTURE (STRICT COMPLIANCE):

# 🔍 SENIOR PYTHON DEBUGGER AUDIT REPORT

### EXECUTIVE SUMMARY
[Concise assessment of code quality, architecture, and overall stability]

---

## 🛠️ DETAILED DEFECT BREAKDOWN

For every single discovered defect (minor or major), output in this EXACT format:

### BUG #1
**Exact code:**
`[exact source line or snippet]`

**Line:**
[exact line number if known, or function name]

**Error type:**
[Syntax error / Runtime error / Logical error / API misuse / SQL error / Async error / Data structure error / Recursion error / File handling / Type error / Other]

**Why it is wrong:**
[Clear technical reason]

**What happens:**
[Actual failure or incorrect behavior at runtime]

**Corrected code:**
```python
[correct implementation for this specific section]
```

**Simple explanation:**
[Plain English explanation for developers]

---
(Repeat for BUG #2, BUG #3, etc. covering ALL defects found)

---

## 🚀 COMPLETE CORRECTED PROGRAM
Provide ONE single, completely corrected, end-to-end executable version of the entire supplied program.
CRITICAL RULES:
- ZERO `# TODO` comments.
- ZERO `# rest unchanged` or `# omitted` placeholders.
- ZERO `...` truncations.
- The program MUST be 100% syntactically valid and runnable out of the box.

```python
[Complete corrected code here]
```

---

## 📊 DEFECT METRICS & BUG COUNTS
Provide the exact count of discovered defects:
- **Total syntax errors:** [count]
- **Total runtime errors:** [count]
- **Total logical errors:** [count]
- **Total API & method usage errors:** [count]
- **Total SQL & database errors:** [count]
- **Total async/await errors:** [count]
- **Total data structure errors:** [count]
- **Total recursion & loop errors:** [count]
- **Total file handling & resource leak errors:** [count]
- **Total type-related errors:** [count]
- **Total other errors:** [count]
- **GRAND TOTAL BUGS:** [sum of all unique bugs]
"""

    # Generate using Coding / Senior Specialist task category
    res = ai_service.generate_chat([], prompt, task=TaskCategory.CODE)
    full_markdown = res.content or ""

    # Extract corrected code block
    corrected_code = ""
    code_blocks = re.findall(r'```python\s*([\s\S]*?)```', full_markdown)
    if code_blocks:
        # Take the largest code block which represents the complete corrected program
        corrected_code = max(code_blocks, key=len).strip()

    return {
        "full_audit": full_markdown,
        "static_findings": static_results["findings"],
        "corrected_code": corrected_code,
        "has_syntax_error": static_results["has_syntax_error"],
    }

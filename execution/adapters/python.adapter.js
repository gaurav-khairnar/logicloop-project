function buildExecutable({ userCode, functionSignature }) {
    const signature = JSON.stringify(functionSignature || {});

    return `${userCode}

import json
import sys

__LOGICLOOP_SIGNATURE = ${signature}

def __logicloop_parse_scalar(value, type_name):
    text = value.strip()
    if type_name in ("int", "integer"):
        return int(text)
    if type_name in ("long",):
        return int(text)
    if type_name in ("float", "double"):
        return float(text)
    if type_name in ("bool", "boolean"):
        lower = text.lower()
        if lower in ("true", "1"):
            return True
        if lower in ("false", "0"):
            return False
        raise ValueError("Invalid boolean value")
    if type_name in ("string", "str"):
        return text
    return text

def __logicloop_parse_value(raw, type_name):
    normalized = (type_name or "string").strip().lower()
    if normalized.endswith("[]"):
        base = normalized[:-2]
        payload = raw.strip()
        if payload.startswith("["):
            items = json.loads(payload)
            return [__logicloop_parse_scalar(str(item), base) for item in items]
        if not payload:
            return []
        parts = [part.strip() for part in payload.replace(",", " ").split() if part.strip()]
        return [__logicloop_parse_scalar(part, base) for part in parts]
    return __logicloop_parse_scalar(raw, normalized)

def __logicloop_decode_input(raw_input, params, input_mode):
    mode = (input_mode or "lines").lower()
    if mode == "json":
        decoded = json.loads(raw_input or "[]")
        if isinstance(decoded, dict):
            return [decoded.get(param.get("name")) for param in params]
        if not isinstance(decoded, list):
            decoded = [decoded]
        return decoded
    lines = (raw_input or "").splitlines()
    args = []
    for index, param in enumerate(params):
        line_value = lines[index] if index < len(lines) else ""
        args.append(__logicloop_parse_value(line_value, param.get("type", "string")))
    return args

def __logicloop_normalize_output(value):
    if isinstance(value, bool):
        return str(value).lower()
    if isinstance(value, (list, tuple, dict)):
        return json.dumps(value, separators=(",", ":"))
    return str(value)

def __logicloop_run():
    signature = __LOGICLOOP_SIGNATURE
    function_name = signature.get("functionName")
    params = signature.get("params", [])
    input_mode = signature.get("inputMode", "lines")
    if not function_name:
        raise RuntimeError("Function signature is missing functionName")

    # Support both bare top-level functions AND LeetCode-style Solution class methods
    target = globals().get(function_name)
    solution_instance = None
    if not callable(target):
        # Try Solution class (LeetCode style)
        SolutionClass = globals().get("Solution")
        if SolutionClass and callable(getattr(SolutionClass, function_name, None)):
            solution_instance = SolutionClass()
            target = getattr(solution_instance, function_name)
        else:
            raise RuntimeError(f"Missing required function: {function_name}")

    raw_input = sys.stdin.read()
    args = __logicloop_decode_input(raw_input, params, input_mode)
    try:
        result = target(*args)
    except TypeError as err:
        raise RuntimeError(f"Function signature mismatch: {err}") from err
    except Exception as err:
        raise RuntimeError(str(err)) from err
    print(__logicloop_normalize_output(result))

if __name__ == "__main__":
    __logicloop_run()
`;
}

module.exports = {
    buildExecutable
};


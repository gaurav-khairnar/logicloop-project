/**
 * VALUE_RETURN.js — Template for functions that take primitive/array inputs
 * and return a primitive/array value.
 *
 * Handles: int, long, double, bool, string, int[], long[], double[], bool[],
 *          string[], int[][] (matrix)
 *
 * Input contract:
 *   testCase.input is a JSON array of argument strings, one per param.
 *   Example for twoSum([2,7,11,15], 9):
 *     ["[2,7,11,15]", "9"]
 *
 * Design principle:
 *   Arguments are converted to NATIVE LANGUAGE LITERALS at generation time.
 *   No JSON library is required at runtime. No external dependencies.
 *   This makes the generated program portable across any Piston runtime.
 */

const templateId = 'VALUE_RETURN';
const supportedLanguages = ['python', 'java', 'cpp'];

function generate({ executionSpec, testCase, userCode, language }) {
    if (language === 'python') return generatePython(executionSpec, testCase, userCode);
    if (language === 'java') return generateJava(executionSpec, testCase, userCode);
    if (language === 'cpp') return generateCpp(executionSpec, testCase, userCode);
    throw new Error(`VALUE_RETURN: unsupported language ${language}`);
}

// ─── Shared: parse testCase.input into per-param raw values ──────────────────

/**
 * testCase.input is a JSON array string like: ["[2,7,11,15]","9"]
 * Returns an array of raw strings, one per param.
 */
function parseInputArgs(testCase) {
    try {
        return JSON.parse(testCase.input);
    } catch (e) {
        throw new Error(`VALUE_RETURN: testCase.input is not valid JSON: ${testCase.input}`);
    }
}

// ─── Python ──────────────────────────────────────────────────────────────────

function generatePython(spec, testCase, userCode) {
    const { functionName, params, returnType } = spec;
    const rawArgs = parseInputArgs(testCase);

    // Build per-param conversion expressions
    const argExprs = params.map((p, i) => {
        return `    ${p.name} = __ll_convert(${JSON.stringify(rawArgs[i])}, ${JSON.stringify(p.type)})`;
    }).join('\n');

    const callArgs = params.map(p => p.name).join(', ');

    return `${userCode}

# ── LogicLoop Judge Harness ──────────────────────────────────────────────────
# This section is generated. It is not part of the user's solution.
import json as __ll_json

def __ll_convert(raw, type_name):
    t = type_name.lower()
    if t == 'int':    return int(raw)
    if t == 'long':   return int(raw)
    if t == 'double': return float(raw)
    if t == 'bool':   return str(raw).lower() in ('true', '1')
    if t == 'string': return str(raw)
    if t == 'int[]':
        v = __ll_json.loads(raw) if isinstance(raw, str) else raw
        return [int(x) for x in v]
    if t == 'long[]':
        v = __ll_json.loads(raw) if isinstance(raw, str) else raw
        return [int(x) for x in v]
    if t == 'double[]':
        v = __ll_json.loads(raw) if isinstance(raw, str) else raw
        return [float(x) for x in v]
    if t == 'bool[]':
        v = __ll_json.loads(raw) if isinstance(raw, str) else raw
        return [str(x).lower() in ('true', '1') for x in v]
    if t == 'string[]':
        v = __ll_json.loads(raw) if isinstance(raw, str) else raw
        return [str(x) for x in v]
    if t == 'int[][]':
        v = __ll_json.loads(raw) if isinstance(raw, str) else raw
        return [[int(x) for x in row] for row in v]
    raise ValueError(f'Unknown type: {type_name}')

def __ll_serialize(value, return_type):
    t = return_type.lower()
    if t == 'bool':    return 'true' if value else 'false'
    if t == 'string':  return str(value)
    if t in ('int', 'long', 'double'): return str(value)
    # Arrays and matrices: JSON compact
    return __ll_json.dumps(value, separators=(',', ':'))

def __ll_main():
${argExprs}
    result = ${functionName}(${callArgs})
    print(__ll_serialize(result, ${JSON.stringify(returnType)}))

__ll_main()
`;
}

// ─── Java ────────────────────────────────────────────────────────────────────
// Strategy: convert each arg to a Java literal at generation time.
// No JSON library needed at runtime — zero external dependencies.

function generateJava(spec, testCase, userCode) {
    const { functionName, params, returnType } = spec;
    const rawArgs = parseInputArgs(testCase);

    const argDecls = params.map((p, i) => {
        const javaType = toJavaType(p.type);
        const literal = toJavaLiteral(rawArgs[i], p.type);
        return `        ${javaType} ${p.name} = ${literal};`;
    }).join('\n');

    const callArgs = params.map(p => p.name).join(', ');
    const javaRetType = toJavaType(returnType);
    const printStmt = toJavaPrint('result', returnType);

    // 🔥 FIX: Remove any import statements from userCode to avoid duplicates
    const cleanUserCode = userCode.replace(/^\s*import\s+.*?;\s*$/gm, '').trim();

    // 🔥 FIX: Put Main class FIRST so Piston v1 executes it (not Solution)
    // Main MUST be the first public class in the file for Java to execute it
    return `import java.util.*;
import java.io.*;

// ── LogicLoop Judge Harness ──────────────────────────────────────────────────
// Generated by LogicLoop. Main class must come FIRST for proper execution.
public class Main {
    // ── Serialization helpers ────────────────────────────────────────────────
    static String serializeIntArr(int[] v) {
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < v.length; i++) { if (i > 0) sb.append(","); sb.append(v[i]); }
        return sb.append("]").toString();
    }
    static String serializeLongArr(long[] v) {
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < v.length; i++) { if (i > 0) sb.append(","); sb.append(v[i]); }
        return sb.append("]").toString();
    }
    static String serializeDoubleArr(double[] v) {
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < v.length; i++) { if (i > 0) sb.append(","); sb.append(v[i]); }
        return sb.append("]").toString();
    }
    static String serializeBoolArr(boolean[] v) {
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < v.length; i++) { if (i > 0) sb.append(","); sb.append(v[i]); }
        return sb.append("]").toString();
    }
    static String serializeStringArr(String[] v) {
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < v.length; i++) {
            if (i > 0) sb.append(",");
            sb.append("\\"").append(v[i].replace("\\\\", "\\\\\\\\").replace("\\"", "\\\\\\"")).append("\\"");
        }
        return sb.append("]").toString();
    }
    static String serializeIntMatrix(int[][] v) {
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < v.length; i++) { if (i > 0) sb.append(","); sb.append(serializeIntArr(v[i])); }
        return sb.append("]").toString();
    }
    static String serializeListInt(List<Integer> v) {
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < v.size(); i++) { if (i > 0) sb.append(","); sb.append(v.get(i)); }
        return sb.append("]").toString();
    }

    public static void main(String[] args) throws Exception {
${argDecls}
        ${javaRetType} result = new Solution().${functionName}(${callArgs});
        ${printStmt}
    }
}

// ── User Solution ────────────────────────────────────────────────────────────
${cleanUserCode}
`;
}

/**
 * Convert a raw JSON string arg to a Java literal expression.
 * This runs at generation time — no JSON parsing at runtime.
 */
function toJavaLiteral(raw, type) {
    switch (type) {
        case 'int': return `${parseInt(raw, 10)}`;
        case 'long': return `${parseInt(raw, 10)}L`;
        case 'double': return `${parseFloat(raw)}`;
        case 'bool': return raw.trim() === 'true' || raw.trim() === '1' ? 'true' : 'false';
        case 'string': return `"${raw.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
        case 'int[]': {
            const arr = JSON.parse(raw);
            return `new int[]{${arr.join(', ')}}`;
        }
        case 'long[]': {
            const arr = JSON.parse(raw);
            return `new long[]{${arr.map(x => x + 'L').join(', ')}}`;
        }
        case 'double[]': {
            const arr = JSON.parse(raw);
            return `new double[]{${arr.join(', ')}}`;
        }
        case 'bool[]': {
            const arr = JSON.parse(raw);
            return `new boolean[]{${arr.map(x => x ? 'true' : 'false').join(', ')}}`;
        }
        case 'string[]': {
            const arr = JSON.parse(raw);
            const escaped = arr.map(s => `"${String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`);
            return `new String[]{${escaped.join(', ')}}`;
        }
        case 'int[][]': {
            const matrix = JSON.parse(raw);
            const rows = matrix.map(row => `new int[]{${row.join(', ')}}`);
            return `new int[][]{${rows.join(', ')}}`;
        }
        default:
            throw new Error(`VALUE_RETURN Java literal: unknown type "${type}"`);
    }
}

function toJavaType(t) {
    const map = {
        'int': 'int', 'long': 'long', 'double': 'double',
        'bool': 'boolean', 'string': 'String',
        'int[]': 'int[]', 'long[]': 'long[]', 'double[]': 'double[]',
        'bool[]': 'boolean[]', 'string[]': 'String[]',
        'int[][]': 'int[][]',
        'List<Integer>': 'List<Integer>'
    };
    if (!map[t]) throw new Error(`VALUE_RETURN Java: unknown type "${t}"`);
    return map[t];
}

function toJavaPrint(varName, returnType) {
    switch (returnType) {
        case 'int': return `System.out.println(${varName});`;
        case 'long': return `System.out.println(${varName});`;
        case 'double': return `System.out.println(${varName});`;
        case 'bool': return `System.out.println(${varName});`;
        case 'string': return `System.out.println(${varName});`;
        case 'int[]': return `System.out.println(serializeIntArr(${varName}));`;
        case 'long[]': return `System.out.println(serializeLongArr(${varName}));`;
        case 'double[]': return `System.out.println(serializeDoubleArr(${varName}));`;
        case 'bool[]': return `System.out.println(serializeBoolArr(${varName}));`;
        case 'string[]': return `System.out.println(serializeStringArr(${varName}));`;
        case 'int[][]': return `System.out.println(serializeIntMatrix(${varName}));`;
        case 'List<Integer>': return `System.out.println(serializeListInt(${varName}));`;
        default: return `System.out.println(${varName});`;
    }
}

// ─── C++ ─────────────────────────────────────────────────────────────────────
// Strategy: convert each arg to a C++ literal at generation time.
// No nlohmann/json or any external library needed — zero dependencies.

function generateCpp(spec, testCase, userCode) {
    const { functionName, params, returnType } = spec;
    const rawArgs = parseInputArgs(testCase);

    const argDecls = params.map((p, i) => {
        const cppType = toCppType(p.type);
        const literal = toCppLiteral(rawArgs[i], p.type);
        return `    ${cppType} ${p.name} = ${literal};`;
    }).join('\n');

    const callArgs = params.map(p => p.name).join(', ');
    const cppRetType = toCppType(returnType);
    const outputStmt = toCppOutput('result', returnType);

    return `#include <bits/stdc++.h>
using namespace std;

${userCode}

// ── LogicLoop Judge Harness ──────────────────────────────────────────────────
// Generated by LogicLoop. No external libraries required.
namespace ll {
    static string serializeIntVec(const vector<int>& v) {
        string s = "[";
        for (int i = 0; i < (int)v.size(); i++) { if (i) s += ","; s += to_string(v[i]); }
        return s + "]";
    }
    static string serializeLLVec(const vector<long long>& v) {
        string s = "[";
        for (int i = 0; i < (int)v.size(); i++) { if (i) s += ","; s += to_string(v[i]); }
        return s + "]";
    }
    static string serializeDoubleVec(const vector<double>& v) {
        string s = "[";
        for (int i = 0; i < (int)v.size(); i++) {
            if (i) s += ",";
            ostringstream oss; oss << v[i]; s += oss.str();
        }
        return s + "]";
    }
    static string serializeBoolVec(const vector<bool>& v) {
        string s = "[";
        for (int i = 0; i < (int)v.size(); i++) { if (i) s += ","; s += (v[i] ? "true" : "false"); }
        return s + "]";
    }
    static string serializeStrVec(const vector<string>& v) {
        string s = "[";
        for (int i = 0; i < (int)v.size(); i++) {
            if (i) s += ",";
            s += "\\"" + v[i] + "\\"";
        }
        return s + "]";
    }
    static string serializeIntMatrix(const vector<vector<int>>& v) {
        string s = "[";
        for (int i = 0; i < (int)v.size(); i++) { if (i) s += ","; s += serializeIntVec(v[i]); }
        return s + "]";
    }
}

int main() {
    try {
${argDecls}
        Solution sol;
        ${cppRetType} result = sol.${functionName}(${callArgs});
        ${outputStmt}
        return 0;
    } catch (const exception& e) {
        cerr << e.what();
        return 1;
    }
}
`;
}

/**
 * Convert a raw JSON string arg to a C++ literal expression.
 * Runs at generation time — no JSON parsing at runtime.
 */
function toCppLiteral(raw, type) {
    switch (type) {
        case 'int': return `${parseInt(raw, 10)}`;
        case 'long': return `${parseInt(raw, 10)}LL`;
        case 'double': return `${parseFloat(raw)}`;
        case 'bool': return raw.trim() === 'true' || raw.trim() === '1' ? 'true' : 'false';
        case 'string': return `"${raw.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
        case 'int[]': {
            const arr = JSON.parse(raw);
            return `vector<int>{${arr.join(', ')}}`;
        }
        case 'long[]': {
            const arr = JSON.parse(raw);
            return `vector<long long>{${arr.map(x => x + 'LL').join(', ')}}`;
        }
        case 'double[]': {
            const arr = JSON.parse(raw);
            return `vector<double>{${arr.join(', ')}}`;
        }
        case 'bool[]': {
            const arr = JSON.parse(raw);
            return `vector<bool>{${arr.map(x => x ? 'true' : 'false').join(', ')}}`;
        }
        case 'string[]': {
            const arr = JSON.parse(raw);
            const escaped = arr.map(s => `"${String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`);
            return `vector<string>{${escaped.join(', ')}}`;
        }
        case 'int[][]': {
            const matrix = JSON.parse(raw);
            const rows = matrix.map(row => `vector<int>{${row.join(', ')}}`);
            return `vector<vector<int>>{${rows.join(', ')}}`;
        }
        default:
            throw new Error(`VALUE_RETURN C++ literal: unknown type "${type}"`);
    }
}

function toCppType(t) {
    const map = {
        'int': 'int', 'long': 'long long', 'double': 'double',
        'bool': 'bool', 'string': 'string',
        'int[]': 'vector<int>', 'long[]': 'vector<long long>',
        'double[]': 'vector<double>', 'bool[]': 'vector<bool>',
        'string[]': 'vector<string>', 'int[][]': 'vector<vector<int>>'
    };
    if (!map[t]) throw new Error(`VALUE_RETURN C++: unknown type "${t}"`);
    return map[t];
}

function toCppOutput(varName, returnType) {
    switch (returnType) {
        case 'int': return `cout << ${varName} << endl;`;
        case 'long': return `cout << ${varName} << endl;`;
        case 'double': return `cout << ${varName} << endl;`;
        case 'bool': return `cout << (${varName} ? "true" : "false") << endl;`;
        case 'string': return `cout << ${varName} << endl;`;
        case 'int[]': return `cout << ll::serializeIntVec(${varName}) << endl;`;
        case 'long[]': return `cout << ll::serializeLLVec(${varName}) << endl;`;
        case 'double[]': return `cout << ll::serializeDoubleVec(${varName}) << endl;`;
        case 'bool[]': return `cout << ll::serializeBoolVec(${varName}) << endl;`;
        case 'string[]': return `cout << ll::serializeStrVec(${varName}) << endl;`;
        case 'int[][]': return `cout << ll::serializeIntMatrix(${varName}) << endl;`;
        default: return `cout << ${varName} << endl;`;
    }
}

module.exports = { templateId, supportedLanguages, generate };

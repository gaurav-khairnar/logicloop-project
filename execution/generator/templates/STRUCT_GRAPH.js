/**
 * STRUCT_GRAPH.js — Template for graph problems.
 *
 * The judge builds adjacency structures from edge lists.
 * Input: testCase.input[0] = n (number of nodes), testCase.input[1] = edges array
 *
 * Example for numIslands([[1,1,0],[0,1,0],[0,0,1]]):
 *   testCase.input = ["[[1,1,0],[0,1,0],[0,0,1]]"]
 *
 * For graph connectivity problems:
 *   testCase.input = ["5", "[[0,1],[1,2],[3,4]]"]
 *   (n=5, edges=[[0,1],[1,2],[3,4]])
 *
 * The template supports:
 *   - 'graph_edges' → builds vector<vector<int>> adjacency list from edge list
 *   - 'int[][]'     → passes 2D grid directly (for grid-based graph problems)
 *   - 'int'         → integer param
 */

const templateId = 'STRUCT_GRAPH';
const supportedLanguages = ['python', 'java', 'cpp'];

function generate({ executionSpec, testCase, userCode, language }) {
    if (language === 'python') return generatePython(executionSpec, testCase, userCode);
    if (language === 'java') return generateJava(executionSpec, testCase, userCode);
    if (language === 'cpp') return generateCpp(executionSpec, testCase, userCode);
    throw new Error(`STRUCT_GRAPH: unsupported language ${language}`);
}

// ─── Python ──────────────────────────────────────────────────────────────────

function generatePython(spec, testCase, userCode) {
    const { functionName, params, returnType } = spec;
    const inputJson = testCase.input; // already a JSON array string — do NOT JSON.stringify again

    const argExprs = params.map((p, i) => {
        if (p.type === 'graph_edges') {
            return `    ${p.name} = __ll_json.loads(args_raw[${i}])`;
        }
        if (p.type === 'int[][]') {
            return `    ${p.name} = __ll_json.loads(args_raw[${i}])`;
        }
        if (p.type === 'int') {
            return `    ${p.name} = int(args_raw[${i}])`;
        }
        return `    ${p.name} = __ll_json.loads(args_raw[${i}])`;
    }).join('\n');

    const callArgs = params.map(p => p.name).join(', ');

    return `# ── User Code (injected verbatim) ────────────────────────────────────────────
${userCode}

# ── LogicLoop Judge Harness ──────────────────────────────────────────────────
import json as __ll_json

def __ll_main():
    args_raw = __ll_json.loads(${JSON.stringify(inputJson)})
${argExprs}
    result = Solution().${functionName}(${callArgs})
    if isinstance(result, bool):
        print(str(result).lower())
    elif isinstance(result, (list, dict)):
        print(__ll_json.dumps(result, separators=(',', ':')))
    else:
        print(result)

__ll_main()
`;
}

// ─── Java ────────────────────────────────────────────────────────────────────

function generateJava(spec, testCase, userCode) {
    const { functionName, params, returnType } = spec;
    const inputJson = testCase.input; // already a JSON array string — do NOT JSON.stringify again

    const argDecls = params.map((p, i) => {
        if (p.type === 'int') {
            return `        int ${p.name} = Integer.parseInt(argsRaw.get(${i}).toString());`;
        }
        if (p.type === 'int[][]' || p.type === 'graph_edges') {
            return `        int[][] ${p.name} = LLGraphHarness.toIntMatrix(argsRaw.get(${i}).toString());`;
        }
        return `        int ${p.name} = Integer.parseInt(argsRaw.get(${i}).toString());`;
    }).join('\n');

    const callArgs = params.map(p => p.name).join(', ');
    const returnJavaType = returnType === 'int' ? 'int' : returnType === 'bool' ? 'boolean' : 'int';

    return `import org.json.*;
import java.util.*;

// ── User Code (injected verbatim) ────────────────────────────────────────────
${userCode}

// ── LogicLoop Judge Harness ──────────────────────────────────────────────────
class LLGraphHarness {
    static int[][] toIntMatrix(String raw) {
        JSONArray outer = new JSONArray(raw);
        int[][] r = new int[outer.length()][];
        for (int i = 0; i < outer.length(); i++) {
            JSONArray inner = outer.getJSONArray(i);
            r[i] = new int[inner.length()];
            for (int j = 0; j < inner.length(); j++) r[i][j] = inner.getInt(j);
        }
        return r;
    }
}

public class Main {
    public static void main(String[] args) throws Exception {
        JSONArray argsRaw = new JSONArray(${JSON.stringify(inputJson)});
${argDecls}
        ${returnJavaType} result = new Solution().${functionName}(${callArgs});
        System.out.println(result);
    }
}
`;
}

// ─── C++ ─────────────────────────────────────────────────────────────────────

function generateCpp(spec, testCase, userCode) {
    const { functionName, params, returnType } = spec;
    const inputJson = testCase.input; // already a JSON array string — do NOT JSON.stringify again

    const argDecls = params.map((p, i) => {
        if (p.type === 'int') {
            return `    int ${p.name} = ARGS[${i}].get<int>();`;
        }
        if (p.type === 'int[][]' || p.type === 'graph_edges') {
            return `    vector<vector<int>> ${p.name} = ARGS[${i}].get<vector<vector<int>>>();`;
        }
        return `    int ${p.name} = ARGS[${i}].get<int>();`;
    }).join('\n');

    const callArgs = params.map(p => p.name).join(', ');
    const cppReturnType = returnType === 'bool' ? 'bool' : 'int';
    const outputStmt = returnType === 'bool'
        ? 'cout << (result ? "true" : "false") << endl;'
        : 'cout << result << endl;';

    return `#include <bits/stdc++.h>
#include <nlohmann/json.hpp>
using namespace std;
using json = nlohmann::json;

// ── User Code (injected verbatim) ────────────────────────────────────────────
${userCode}

// ── LogicLoop Judge Harness ──────────────────────────────────────────────────
namespace ll {
    static json ARGS = json::parse(${JSON.stringify(inputJson)});
}

int main() {
    try {
${argDecls}
        Solution sol;
        ${cppReturnType} result = sol.${functionName}(${callArgs});
        ${outputStmt}
        return 0;
    } catch (const exception& e) {
        cerr << e.what();
        return 1;
    }
}
`;
}

module.exports = { templateId, supportedLanguages, generate };

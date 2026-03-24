/**
 * STRUCT_LINKED_LIST.js — Template for problems using singly linked lists.
 *
 * The judge defines ListNode. The user never defines it.
 * Input: testCase.input is a JSON array where list params are arrays of values.
 *
 * Example for reverseList([1,2,3,4,5]):
 *   testCase.input = ["[1,2,3,4,5]"]
 *
 * Output: serialized as a JSON array (e.g., "[5,4,3,2,1]")
 *
 * Supported param types for this template:
 *   - 'linked_list<int>'  → ListNode* built from int[]
 *   - 'int', 'int[]', etc. (standard VALUE_RETURN types also supported)
 *
 * Return type for this template:
 *   - 'linked_list<int>' → serialized as int[]
 */

const templateId = 'STRUCT_LINKED_LIST';
const supportedLanguages = ['python', 'java', 'cpp'];

function generate({ executionSpec, testCase, userCode, language }) {
    if (language === 'python') return generatePython(executionSpec, testCase, userCode);
    if (language === 'java') return generateJava(executionSpec, testCase, userCode);
    if (language === 'cpp') return generateCpp(executionSpec, testCase, userCode);
    throw new Error(`STRUCT_LINKED_LIST: unsupported language ${language}`);
}

// ─── Python ──────────────────────────────────────────────────────────────────

function generatePython(spec, testCase, userCode) {
    const { functionName, params, returnType } = spec;
    const inputJson = testCase.input; // already a JSON array string — do NOT JSON.stringify again

    const argExprs = params.map((p, i) => {
        if (p.type === 'linked_list<int>') {
            return `    ${p.name} = __ll_build_list(__ll_json.loads(args_raw[${i}]))`;
        }
        return `    ${p.name} = __ll_convert_scalar(args_raw[${i}], ${JSON.stringify(p.type)})`;
    }).join('\n');

    const callArgs = params.map(p => p.name).join(', ');

    const serializeResult = returnType === 'linked_list<int>'
        ? `__ll_serialize_list(result)`
        : `str(result)`;

    return `# ── LogicLoop Judge Type Definitions ────────────────────────────────────────
class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

# ── User Code (injected verbatim) ────────────────────────────────────────────
${userCode}

# ── LogicLoop Judge Harness ──────────────────────────────────────────────────
import json as __ll_json

def __ll_build_list(vals):
    dummy = ListNode(0)
    cur = dummy
    for v in vals:
        cur.next = ListNode(int(v))
        cur = cur.next
    return dummy.next

def __ll_serialize_list(head):
    result = []
    while head:
        result.append(head.val)
        head = head.next
    return __ll_json.dumps(result, separators=(',', ':'))

def __ll_convert_scalar(raw, type_name):
    t = type_name.lower()
    if t == 'int':    return int(raw)
    if t == 'string': return str(raw)
    if t == 'bool':   return str(raw).lower() in ('true', '1')
    return raw

def __ll_main():
    args_raw = __ll_json.loads(${JSON.stringify(inputJson)})
${argExprs}
    result = Solution().${functionName}(${callArgs})
    print(${serializeResult})

__ll_main()
`;
}

// ─── Java ────────────────────────────────────────────────────────────────────

function generateJava(spec, testCase, userCode) {
    const { functionName, params, returnType } = spec;
    const inputJson = testCase.input; // already a JSON array string — do NOT JSON.stringify again

    const argDecls = params.map((p, i) => {
        if (p.type === 'linked_list<int>') {
            return `        ListNode ${p.name} = LLHarness.buildList(new org.json.JSONArray(argsRaw.get(${i}).toString()));`;
        }
        return `        int ${p.name} = Integer.parseInt(argsRaw.get(${i}).toString());`;
    }).join('\n');

    const callArgs = params.map(p => p.name).join(', ');
    const returnJavaType = returnType === 'linked_list<int>' ? 'ListNode' : 'int';
    const serializeExpr = returnType === 'linked_list<int>'
        ? 'LLHarness.serializeList(result)'
        : 'String.valueOf(result)';

    return `import org.json.*;

// ── LogicLoop Judge Type Definitions ────────────────────────────────────────
class ListNode {
    int val;
    ListNode next;
    ListNode(int val) { this.val = val; }
}

// ── User Code (injected verbatim) ────────────────────────────────────────────
${userCode}

// ── LogicLoop Judge Harness ──────────────────────────────────────────────────
class LLHarness {
    static ListNode buildList(JSONArray arr) {
        ListNode dummy = new ListNode(0);
        ListNode cur = dummy;
        for (int i = 0; i < arr.length(); i++) {
            cur.next = new ListNode(arr.getInt(i));
            cur = cur.next;
        }
        return dummy.next;
    }
    static String serializeList(ListNode head) {
        JSONArray arr = new JSONArray();
        while (head != null) { arr.put(head.val); head = head.next; }
        return arr.toString();
    }
}

public class Main {
    public static void main(String[] args) throws Exception {
        JSONArray argsRaw = new JSONArray(${JSON.stringify(inputJson)});
${argDecls}
        ${returnJavaType} result = new Solution().${functionName}(${callArgs});
        System.out.println(${serializeExpr});
    }
}
`;
}

// ─── C++ ─────────────────────────────────────────────────────────────────────

function generateCpp(spec, testCase, userCode) {
    const { functionName, params, returnType } = spec;
    const inputJson = testCase.input; // already a JSON array string — do NOT JSON.stringify again

    const argDecls = params.map((p, i) => {
        if (p.type === 'linked_list<int>') {
            return `    ListNode* ${p.name} = ll::buildList(ARGS[${i}].get<vector<int>>());`;
        }
        return `    int ${p.name} = ARGS[${i}].get<int>();`;
    }).join('\n');

    const callArgs = params.map(p => p.name).join(', ');
    const cppReturnType = returnType === 'linked_list<int>' ? 'ListNode*' : 'int';
    const outputStmt = returnType === 'linked_list<int>'
        ? 'cout << ll::serializeList(result) << endl;'
        : 'cout << result << endl;';

    return `#include <bits/stdc++.h>
#include <nlohmann/json.hpp>
using namespace std;
using json = nlohmann::json;

// ── LogicLoop Judge Type Definitions ────────────────────────────────────────
struct ListNode {
    int val;
    ListNode* next;
    ListNode(int x) : val(x), next(nullptr) {}
};

// ── User Code (injected verbatim) ────────────────────────────────────────────
${userCode}

// ── LogicLoop Judge Harness ──────────────────────────────────────────────────
namespace ll {
    static json ARGS = json::parse(${JSON.stringify(inputJson)});

    static ListNode* buildList(const vector<int>& vals) {
        ListNode dummy(0);
        ListNode* cur = &dummy;
        for (int v : vals) { cur->next = new ListNode(v); cur = cur->next; }
        return dummy.next;
    }
    static string serializeList(ListNode* head) {
        json arr = json::array();
        while (head) { arr.push_back(head->val); head = head->next; }
        return arr.dump();
    }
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

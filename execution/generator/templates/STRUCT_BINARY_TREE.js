/**
 * STRUCT_BINARY_TREE.js — Template for problems using binary trees.
 *
 * The judge defines TreeNode. The user never defines it.
 * Input: level-order array (BFS order, null for missing nodes).
 *
 * Example for maxDepth([3,9,20,null,null,15,7]):
 *   testCase.input = ["[3,9,20,null,null,15,7]"]
 *
 * Output: serialized as level-order JSON array (for tree return types)
 *         or as a primitive (for int/bool return types)
 */

const templateId = 'STRUCT_BINARY_TREE';
const supportedLanguages = ['python', 'java', 'cpp'];

function generate({ executionSpec, testCase, userCode, language }) {
    if (language === 'python') return generatePython(executionSpec, testCase, userCode);
    if (language === 'java') return generateJava(executionSpec, testCase, userCode);
    if (language === 'cpp') return generateCpp(executionSpec, testCase, userCode);
    throw new Error(`STRUCT_BINARY_TREE: unsupported language ${language}`);
}

// ─── Python ──────────────────────────────────────────────────────────────────

function generatePython(spec, testCase, userCode) {
    const { functionName, params, returnType } = spec;
    const inputJson = testCase.input; // already a JSON array string — do NOT JSON.stringify again

    const argExprs = params.map((p, i) => {
        if (p.type === 'binary_tree<int>') {
            return `    ${p.name} = __ll_build_tree(__ll_json.loads(args_raw[${i}]))`;
        }
        return `    ${p.name} = int(args_raw[${i}])`;
    }).join('\n');

    const callArgs = params.map(p => p.name).join(', ');

    const serializeResult = returnType === 'binary_tree<int>'
        ? `__ll_json.dumps(__ll_serialize_tree(result), separators=(',', ':'))`
        : `str(result).lower() if isinstance(result, bool) else str(result)`;

    return `# ── LogicLoop Judge Type Definitions ────────────────────────────────────────
class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right

# ── User Code (injected verbatim) ────────────────────────────────────────────
${userCode}

# ── LogicLoop Judge Harness ──────────────────────────────────────────────────
import json as __ll_json
from collections import deque as __ll_deque

def __ll_build_tree(vals):
    if not vals or vals[0] is None:
        return None
    root = TreeNode(int(vals[0]))
    queue = __ll_deque([root])
    i = 1
    while queue and i < len(vals):
        node = queue.popleft()
        if i < len(vals) and vals[i] is not None:
            node.left = TreeNode(int(vals[i]))
            queue.append(node.left)
        i += 1
        if i < len(vals) and vals[i] is not None:
            node.right = TreeNode(int(vals[i]))
            queue.append(node.right)
        i += 1
    return root

def __ll_serialize_tree(root):
    if not root:
        return []
    result = []
    queue = __ll_deque([root])
    while queue:
        node = queue.popleft()
        if node:
            result.append(node.val)
            queue.append(node.left)
            queue.append(node.right)
        else:
            result.append(None)
    while result and result[-1] is None:
        result.pop()
    return result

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
        if (p.type === 'binary_tree<int>') {
            return `        TreeNode ${p.name} = LLTreeHarness.buildTree(new org.json.JSONArray(argsRaw.get(${i}).toString()));`;
        }
        return `        int ${p.name} = Integer.parseInt(argsRaw.get(${i}).toString());`;
    }).join('\n');

    const callArgs = params.map(p => p.name).join(', ');
    const returnJavaType = returnType === 'binary_tree<int>' ? 'TreeNode' : 'int';
    const serializeExpr = returnType === 'binary_tree<int>'
        ? 'LLTreeHarness.serializeTree(result)'
        : 'String.valueOf(result)';

    return `import org.json.*;
import java.util.*;

// ── LogicLoop Judge Type Definitions ────────────────────────────────────────
class TreeNode {
    int val;
    TreeNode left, right;
    TreeNode(int val) { this.val = val; }
}

// ── User Code (injected verbatim) ────────────────────────────────────────────
${userCode}

// ── LogicLoop Judge Harness ──────────────────────────────────────────────────
class LLTreeHarness {
    static TreeNode buildTree(JSONArray arr) {
        if (arr.length() == 0 || arr.isNull(0)) return null;
        TreeNode root = new TreeNode(arr.getInt(0));
        Queue<TreeNode> q = new LinkedList<>();
        q.add(root);
        int i = 1;
        while (!q.isEmpty() && i < arr.length()) {
            TreeNode node = q.poll();
            if (i < arr.length() && !arr.isNull(i)) {
                node.left = new TreeNode(arr.getInt(i));
                q.add(node.left);
            }
            i++;
            if (i < arr.length() && !arr.isNull(i)) {
                node.right = new TreeNode(arr.getInt(i));
                q.add(node.right);
            }
            i++;
        }
        return root;
    }
    static String serializeTree(TreeNode root) {
        if (root == null) return "[]";
        JSONArray arr = new JSONArray();
        Queue<TreeNode> q = new LinkedList<>();
        q.add(root);
        while (!q.isEmpty()) {
            TreeNode node = q.poll();
            if (node == null) { arr.put(JSONObject.NULL); continue; }
            arr.put(node.val);
            q.add(node.left);
            q.add(node.right);
        }
        // trim trailing nulls
        while (arr.length() > 0 && arr.isNull(arr.length() - 1))
            arr.remove(arr.length() - 1);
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
        if (p.type === 'binary_tree<int>') {
            return `    TreeNode* ${p.name} = ll::buildTree(ARGS[${i}]);`;
        }
        return `    int ${p.name} = ARGS[${i}].get<int>();`;
    }).join('\n');

    const callArgs = params.map(p => p.name).join(', ');
    const cppReturnType = returnType === 'binary_tree<int>' ? 'TreeNode*' : 'int';
    const outputStmt = returnType === 'binary_tree<int>'
        ? 'cout << ll::serializeTree(result) << endl;'
        : 'cout << result << endl;';

    return `#include <bits/stdc++.h>
#include <nlohmann/json.hpp>
using namespace std;
using json = nlohmann::json;

// ── LogicLoop Judge Type Definitions ────────────────────────────────────────
struct TreeNode {
    int val;
    TreeNode* left;
    TreeNode* right;
    TreeNode(int x) : val(x), left(nullptr), right(nullptr) {}
};

// ── User Code (injected verbatim) ────────────────────────────────────────────
${userCode}

// ── LogicLoop Judge Harness ──────────────────────────────────────────────────
namespace ll {
    static json ARGS = json::parse(${JSON.stringify(inputJson)});

    static TreeNode* buildTree(const json& arr) {
        if (arr.empty() || arr[0].is_null()) return nullptr;
        TreeNode* root = new TreeNode(arr[0].get<int>());
        queue<TreeNode*> q;
        q.push(root);
        size_t i = 1;
        while (!q.empty() && i < arr.size()) {
            TreeNode* node = q.front(); q.pop();
            if (i < arr.size() && !arr[i].is_null()) {
                node->left = new TreeNode(arr[i].get<int>());
                q.push(node->left);
            }
            i++;
            if (i < arr.size() && !arr[i].is_null()) {
                node->right = new TreeNode(arr[i].get<int>());
                q.push(node->right);
            }
            i++;
        }
        return root;
    }
    static string serializeTree(TreeNode* root) {
        if (!root) return "[]";
        json arr = json::array();
        queue<TreeNode*> q;
        q.push(root);
        while (!q.empty()) {
            TreeNode* node = q.front(); q.pop();
            if (!node) { arr.push_back(nullptr); continue; }
            arr.push_back(node->val);
            q.push(node->left);
            q.push(node->right);
        }
        while (!arr.empty() && arr.back().is_null()) arr.erase(arr.size() - 1);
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

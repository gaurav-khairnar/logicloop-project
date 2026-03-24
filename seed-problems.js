/**
 * seed-problems.js (v3 — Closed Execution Architecture)
 *
 * Each problem now stores:
 *  - executionSpec: { python, java, cpp } — the static contract (Layer 1)
 *  - testCases: input = JSON array of arg strings, one per param
 *    e.g. for twoSum([2,7,11,15], 9): input = '["[2,7,11,15]","9"]'
 *  - starterCode: ONLY the solution class — no main(), no I/O
 *
 * The ProgramGenerator (Layer 2) generates the complete harness at runtime.
 * No stdin parsing. No heuristics. No adapter chains.
 *
 * Run: node seed-problems.js
 */

require("dotenv").config();
const mongoose = require("mongoose");
const Problem = require("./models/Problem");

// ---------------------------------------------------------------------------
// Helper: build executionSpec for all three languages (same spec for all)
// ---------------------------------------------------------------------------
function spec(templateId, functionName, params, returnType, deterministic = true) {
    const base = { templateId, functionName, params, returnType, deterministic };
    return { python: base, java: base, cpp: base };
}

// ---------------------------------------------------------------------------
// Helper: convert old-style "line1\nline2" input to JSON array format
// For single-param problems: input is just the value itself (no array needed)
// For multi-param problems: each line becomes one element
// ---------------------------------------------------------------------------
function args(...values) {
    // Each value is already a string representation of the argument
    return JSON.stringify(values);
}

// ---------------------------------------------------------------------------
// Problem definitions
// ---------------------------------------------------------------------------
const PROBLEMS = {

    "Two Sum": {
        executionSpec: spec("VALUE_RETURN", "twoSum",
            [{ name: "nums", type: "int[]" }, { name: "target", type: "int" }],
            "int[]", false  // deterministic=false: [0,1] and [1,0] both valid
        ),
        testCases: [
            { input: args("[2,7,11,15]", "9"), expectedOutput: "[0,1]" },
            { input: args("[3,2,4]", "6"), expectedOutput: "[1,2]" },
            { input: args("[3,3]", "6"), expectedOutput: "[0,1]" }
        ],
        starterCode: {
            python: `class Solution:
    def twoSum(self, nums: list[int], target: int) -> list[int]:
        seen = {}
        for i, num in enumerate(nums):
            complement = target - num
            if complement in seen:
                return [seen[complement], i]
            seen[num] = i
        return []
`,
            java: `import java.util.*;
class Solution {
    public int[] twoSum(int[] nums, int target) {
        Map<Integer, Integer> seen = new HashMap<>();
        for (int i = 0; i < nums.length; i++) {
            int comp = target - nums[i];
            if (seen.containsKey(comp)) return new int[]{seen.get(comp), i};
            seen.put(nums[i], i);
        }
        return new int[]{};
    }
}`,
            cpp: `#include <bits/stdc++.h>
using namespace std;
class Solution {
public:
    vector<int> twoSum(vector<int>& nums, int target) {
        unordered_map<int,int> seen;
        for (int i = 0; i < (int)nums.size(); i++) {
            int comp = target - nums[i];
            if (seen.count(comp)) return {seen[comp], i};
            seen[nums[i]] = i;
        }
        return {};
    }
};`
        }
    },

    "Valid Parentheses": {
        executionSpec: spec("VALUE_RETURN", "isValid",
            [{ name: "s", type: "string" }],
            "bool"
        ),
        testCases: [
            { input: args("()"), expectedOutput: "true" },
            { input: args("()[]{}"), expectedOutput: "true" },
            { input: args("(]"), expectedOutput: "false" },
            { input: args("([)]"), expectedOutput: "false" },
            { input: args("{[]}"), expectedOutput: "true" }
        ],
        starterCode: {
            python: `class Solution:
    def isValid(self, s: str) -> bool:
        stack = []
        mapping = {')': '(', '}': '{', ']': '['}
        for ch in s:
            if ch in mapping:
                top = stack.pop() if stack else '#'
                if mapping[ch] != top:
                    return False
            else:
                stack.append(ch)
        return not stack
`,
            java: `import java.util.*;
class Solution {
    public boolean isValid(String s) {
        Deque<Character> stack = new ArrayDeque<>();
        for (char c : s.toCharArray()) {
            if (c == '(' || c == '[' || c == '{') { stack.push(c); }
            else {
                if (stack.isEmpty()) return false;
                char top = stack.pop();
                if ((c==')' && top!='(') || (c==']' && top!='[') || (c=='}' && top!='{')) return false;
            }
        }
        return stack.isEmpty();
    }
}`,
            cpp: `#include <bits/stdc++.h>
using namespace std;
class Solution {
public:
    bool isValid(string s) {
        stack<char> st;
        for (char c : s) {
            if (c=='(' || c=='[' || c=='{') st.push(c);
            else {
                if (st.empty()) return false;
                char t = st.top(); st.pop();
                if ((c==')' && t!='(') || (c==']' && t!='[') || (c=='}' && t!='{')) return false;
            }
        }
        return st.empty();
    }
};`
        }
    },

    "Maximum Subarray": {
        executionSpec: spec("VALUE_RETURN", "maxSubArray",
            [{ name: "nums", type: "int[]" }],
            "int"
        ),
        testCases: [
            { input: args("[-2,1,-3,4,-1,2,1,-5,4]"), expectedOutput: "6" },
            { input: args("[1]"), expectedOutput: "1" },
            { input: args("[5,4,-1,7,8]"), expectedOutput: "23" }
        ],
        starterCode: {
            python: `class Solution:
    def maxSubArray(self, nums: list[int]) -> int:
        max_sum = cur = nums[0]
        for x in nums[1:]:
            cur = max(x, cur + x)
            max_sum = max(max_sum, cur)
        return max_sum
`,
            java: `class Solution {
    public int maxSubArray(int[] nums) {
        int maxSum = nums[0], cur = nums[0];
        for (int i = 1; i < nums.length; i++) {
            cur = Math.max(nums[i], cur + nums[i]);
            maxSum = Math.max(maxSum, cur);
        }
        return maxSum;
    }
}`,
            cpp: `#include <bits/stdc++.h>
using namespace std;
class Solution {
public:
    int maxSubArray(vector<int>& nums) {
        int maxSum = nums[0], cur = nums[0];
        for (int i = 1; i < (int)nums.size(); i++) {
            cur = max(nums[i], cur + nums[i]);
            maxSum = max(maxSum, cur);
        }
        return maxSum;
    }
};`
        }
    },

    "Binary Search": {
        executionSpec: spec("VALUE_RETURN", "search",
            [{ name: "nums", type: "int[]" }, { name: "target", type: "int" }],
            "int"
        ),
        testCases: [
            { input: args("[-1,0,3,5,9,12]", "9"), expectedOutput: "4" },
            { input: args("[-1,0,3,5,9,12]", "2"), expectedOutput: "-1" },
            { input: args("[5]", "5"), expectedOutput: "0" }
        ],
        starterCode: {
            python: `class Solution:
    def search(self, nums: list[int], target: int) -> int:
        lo, hi = 0, len(nums) - 1
        while lo <= hi:
            mid = (lo + hi) // 2
            if nums[mid] == target: return mid
            elif nums[mid] < target: lo = mid + 1
            else: hi = mid - 1
        return -1
`,
            java: `class Solution {
    public int search(int[] nums, int target) {
        int lo = 0, hi = nums.length - 1;
        while (lo <= hi) {
            int mid = (lo + hi) / 2;
            if (nums[mid] == target) return mid;
            else if (nums[mid] < target) lo = mid + 1;
            else hi = mid - 1;
        }
        return -1;
    }
}`,
            cpp: `#include <bits/stdc++.h>
using namespace std;
class Solution {
public:
    int search(vector<int>& nums, int target) {
        int lo = 0, hi = (int)nums.size() - 1;
        while (lo <= hi) {
            int mid = (lo + hi) / 2;
            if (nums[mid] == target) return mid;
            else if (nums[mid] < target) lo = mid + 1;
            else hi = mid - 1;
        }
        return -1;
    }
};`
        }
    },

    "Climbing Stairs": {
        executionSpec: spec("VALUE_RETURN", "climbStairs",
            [{ name: "n", type: "int" }],
            "int"
        ),
        testCases: [
            { input: args("2"), expectedOutput: "2" },
            { input: args("3"), expectedOutput: "3" },
            { input: args("5"), expectedOutput: "8" }
        ],
        starterCode: {
            python: `class Solution:
    def climbStairs(self, n: int) -> int:
        if n <= 2: return n
        a, b = 1, 2
        for _ in range(3, n + 1):
            a, b = b, a + b
        return b
`,
            java: `class Solution {
    public int climbStairs(int n) {
        if (n <= 2) return n;
        int a = 1, b = 2;
        for (int i = 3; i <= n; i++) { int c = a + b; a = b; b = c; }
        return b;
    }
}`,
            cpp: `#include <bits/stdc++.h>
using namespace std;
class Solution {
public:
    int climbStairs(int n) {
        if (n <= 2) return n;
        int a = 1, b = 2;
        for (int i = 3; i <= n; i++) { int c = a + b; a = b; b = c; }
        return b;
    }
};`
        }
    },

    "Palindrome Number": {
        executionSpec: spec("VALUE_RETURN", "isPalindrome",
            [{ name: "x", type: "int" }],
            "bool"
        ),
        testCases: [
            { input: args("121"), expectedOutput: "true" },
            { input: args("-121"), expectedOutput: "false" },
            { input: args("10"), expectedOutput: "false" },
            { input: args("0"), expectedOutput: "true" }
        ],
        starterCode: {
            python: `class Solution:
    def isPalindrome(self, x: int) -> bool:
        if x < 0: return False
        s = str(x)
        return s == s[::-1]
`,
            java: `class Solution {
    public boolean isPalindrome(int x) {
        if (x < 0) return false;
        String s = Integer.toString(x);
        return s.equals(new StringBuilder(s).reverse().toString());
    }
}`,
            cpp: `#include <bits/stdc++.h>
using namespace std;
class Solution {
public:
    bool isPalindrome(int x) {
        if (x < 0) return false;
        string s = to_string(x), r = s;
        reverse(r.begin(), r.end());
        return s == r;
    }
};`
        }
    },

    "Best Time to Buy and Sell Stock": {
        executionSpec: spec("VALUE_RETURN", "maxProfit",
            [{ name: "prices", type: "int[]" }],
            "int"
        ),
        testCases: [
            { input: args("[7,1,5,3,6,4]"), expectedOutput: "5" },
            { input: args("[7,6,4,3,1]"), expectedOutput: "0" }
        ],
        starterCode: {
            python: `class Solution:
    def maxProfit(self, prices: list[int]) -> int:
        min_price, max_profit = float('inf'), 0
        for p in prices:
            min_price = min(min_price, p)
            max_profit = max(max_profit, p - min_price)
        return max_profit
`,
            java: `class Solution {
    public int maxProfit(int[] prices) {
        int minPrice = Integer.MAX_VALUE, maxProfit = 0;
        for (int p : prices) {
            minPrice = Math.min(minPrice, p);
            maxProfit = Math.max(maxProfit, p - minPrice);
        }
        return maxProfit;
    }
}`,
            cpp: `#include <bits/stdc++.h>
using namespace std;
class Solution {
public:
    int maxProfit(vector<int>& prices) {
        int minP = INT_MAX, maxP = 0;
        for (int p : prices) {
            minP = min(minP, p);
            maxP = max(maxP, p - minP);
        }
        return maxP;
    }
};`
        }
    },

    "Valid Anagram": {
        executionSpec: spec("VALUE_RETURN", "isAnagram",
            [{ name: "s", type: "string" }, { name: "t", type: "string" }],
            "bool"
        ),
        testCases: [
            { input: args("anagram", "nagaram"), expectedOutput: "true" },
            { input: args("rat", "car"), expectedOutput: "false" },
            { input: args("a", "a"), expectedOutput: "true" }
        ],
        starterCode: {
            python: `class Solution:
    def isAnagram(self, s: str, t: str) -> bool:
        return sorted(s) == sorted(t)
`,
            java: `import java.util.*;
class Solution {
    public boolean isAnagram(String s, String t) {
        char[] a = s.toCharArray(), b = t.toCharArray();
        Arrays.sort(a); Arrays.sort(b);
        return Arrays.equals(a, b);
    }
}`,
            cpp: `#include <bits/stdc++.h>
using namespace std;
class Solution {
public:
    bool isAnagram(string s, string t) {
        sort(s.begin(), s.end()); sort(t.begin(), t.end());
        return s == t;
    }
};`
        }
    },

    "Single Number": {
        executionSpec: spec("VALUE_RETURN", "singleNumber",
            [{ name: "nums", type: "int[]" }],
            "int"
        ),
        testCases: [
            { input: args("[2,2,1]"), expectedOutput: "1" },
            { input: args("[4,1,2,1,2]"), expectedOutput: "4" },
            { input: args("[1]"), expectedOutput: "1" }
        ],
        starterCode: {
            python: `class Solution:
    def singleNumber(self, nums: list[int]) -> int:
        result = 0
        for x in nums:
            result ^= x
        return result
`,
            java: `class Solution {
    public int singleNumber(int[] nums) {
        int result = 0;
        for (int x : nums) result ^= x;
        return result;
    }
}`,
            cpp: `#include <bits/stdc++.h>
using namespace std;
class Solution {
public:
    int singleNumber(vector<int>& nums) {
        int result = 0;
        for (int x : nums) result ^= x;
        return result;
    }
};`
        }
    },

    "Fibonacci Number": {
        executionSpec: spec("VALUE_RETURN", "fib",
            [{ name: "n", type: "int" }],
            "int"
        ),
        testCases: [
            { input: args("2"), expectedOutput: "1" },
            { input: args("3"), expectedOutput: "2" },
            { input: args("4"), expectedOutput: "3" },
            { input: args("10"), expectedOutput: "55" }
        ],
        starterCode: {
            python: `class Solution:
    def fib(self, n: int) -> int:
        if n <= 1: return n
        a, b = 0, 1
        for _ in range(2, n + 1):
            a, b = b, a + b
        return b
`,
            java: `class Solution {
    public int fib(int n) {
        if (n <= 1) return n;
        int a = 0, b = 1;
        for (int i = 2; i <= n; i++) { int c = a + b; a = b; b = c; }
        return b;
    }
}`,
            cpp: `#include <bits/stdc++.h>
using namespace std;
class Solution {
public:
    int fib(int n) {
        if (n <= 1) return n;
        int a = 0, b = 1;
        for (int i = 2; i <= n; i++) { int c = a + b; a = b; b = c; }
        return b;
    }
};`
        }
    },

    "House Robber": {
        executionSpec: spec("VALUE_RETURN", "rob",
            [{ name: "nums", type: "int[]" }],
            "int"
        ),
        testCases: [
            { input: args("[1,2,3,1]"), expectedOutput: "4" },
            { input: args("[2,7,9,3,1]"), expectedOutput: "12" },
            { input: args("[5]"), expectedOutput: "5" }
        ],
        starterCode: {
            python: `class Solution:
    def rob(self, nums: list[int]) -> int:
        prev2, prev1 = 0, 0
        for x in nums:
            prev2, prev1 = prev1, max(prev1, prev2 + x)
        return prev1
`,
            java: `class Solution {
    public int rob(int[] nums) {
        int prev2 = 0, prev1 = 0;
        for (int x : nums) {
            int cur = Math.max(prev1, prev2 + x);
            prev2 = prev1; prev1 = cur;
        }
        return prev1;
    }
}`,
            cpp: `#include <bits/stdc++.h>
using namespace std;
class Solution {
public:
    int rob(vector<int>& nums) {
        int prev2 = 0, prev1 = 0;
        for (int x : nums) {
            int cur = max(prev1, prev2 + x);
            prev2 = prev1; prev1 = cur;
        }
        return prev1;
    }
};`
        }
    },

    "Jump Game": {
        executionSpec: spec("VALUE_RETURN", "canJump",
            [{ name: "nums", type: "int[]" }],
            "bool"
        ),
        testCases: [
            { input: args("[2,3,1,1,4]"), expectedOutput: "true" },
            { input: args("[3,2,1,0,4]"), expectedOutput: "false" }
        ],
        starterCode: {
            python: `class Solution:
    def canJump(self, nums: list[int]) -> bool:
        reach = 0
        for i, x in enumerate(nums):
            if i > reach: return False
            reach = max(reach, i + x)
        return True
`,
            java: `class Solution {
    public boolean canJump(int[] nums) {
        int reach = 0;
        for (int i = 0; i < nums.length; i++) {
            if (i > reach) return false;
            reach = Math.max(reach, i + nums[i]);
        }
        return true;
    }
}`,
            cpp: `#include <bits/stdc++.h>
using namespace std;
class Solution {
public:
    bool canJump(vector<int>& nums) {
        int reach = 0;
        for (int i = 0; i < (int)nums.size(); i++) {
            if (i > reach) return false;
            reach = max(reach, i + nums[i]);
        }
        return true;
    }
};`
        }
    },

    "Reverse Linked List": {
        executionSpec: spec("STRUCT_LINKED_LIST", "reverseList",
            [{ name: "head", type: "linked_list<int>" }],
            "linked_list<int>"
        ),
        testCases: [
            { input: args("[1,2,3,4,5]"), expectedOutput: "[5,4,3,2,1]" },
            { input: args("[1,2]"), expectedOutput: "[2,1]" },
            { input: args("[]"), expectedOutput: "[]" }
        ],
        starterCode: {
            python: `# Definition for singly-linked list.
# class ListNode:
#     def __init__(self, val=0, next=None):
#         self.val = val
#         self.next = next
class Solution:
    def reverseList(self, head):
        prev = None
        curr = head
        while curr:
            nxt = curr.next
            curr.next = prev
            prev = curr
            curr = nxt
        return prev
`,
            java: `/**
 * Definition for singly-linked list.
 * public class ListNode {
 *     int val;
 *     ListNode next;
 *     ListNode() {}
 *     ListNode(int val) { this.val = val; }
 *     ListNode(int val, ListNode next) { this.val = val; this.next = next; }
 * }
 */
class Solution {
    public ListNode reverseList(ListNode head) {
        ListNode prev = null, cur = head;
        while (cur != null) {
            ListNode nxt = cur.next;
            cur.next = prev;
            prev = cur;
            cur = nxt;
        }
        return prev;
    }
}`,
            cpp: `/**
 * Definition for singly-linked list.
 * struct ListNode {
 *     int val;
 *     ListNode *next;
 *     ListNode() : val(0), next(nullptr) {}
 *     ListNode(int x) : val(x), next(nullptr) {}
 *     ListNode(int x, ListNode *next) : val(x), next(next) {}
 * };
 */
class Solution {
public:
    ListNode* reverseList(ListNode* head) {
        ListNode* prev = nullptr;
        ListNode* cur = head;
        while (cur) {
            ListNode* nxt = cur->next;
            cur->next = prev;
            prev = cur;
            cur = nxt;
        }
        return prev;
    }
};`
        }
    },

    "Coin Change": {
        executionSpec: spec("VALUE_RETURN", "coinChange",
            [{ name: "coins", type: "int[]" }, { name: "amount", type: "int" }],
            "int"
        ),
        testCases: [
            { input: args("[1,5,11]", "11"), expectedOutput: "1" },
            { input: args("[1,5,11]", "15"), expectedOutput: "3" },
            { input: args("[2]", "3"), expectedOutput: "-1" }
        ],
        starterCode: {
            python: `class Solution:
    def coinChange(self, coins: list[int], amount: int) -> int:
        dp = [float('inf')] * (amount + 1)
        dp[0] = 0
        for c in coins:
            for a in range(c, amount + 1):
                dp[a] = min(dp[a], dp[a - c] + 1)
        return -1 if dp[amount] == float('inf') else dp[amount]
`,
            java: `import java.util.*;
class Solution {
    public int coinChange(int[] coins, int amount) {
        int[] dp = new int[amount + 1];
        Arrays.fill(dp, amount + 1);
        dp[0] = 0;
        for (int c : coins) for (int a = c; a <= amount; a++) dp[a] = Math.min(dp[a], dp[a-c]+1);
        return dp[amount] > amount ? -1 : dp[amount];
    }
}`,
            cpp: `#include <bits/stdc++.h>
using namespace std;
class Solution {
public:
    int coinChange(vector<int>& coins, int amount) {
        vector<int> dp(amount+1, amount+1);
        dp[0] = 0;
        for (int c : coins) for (int a = c; a <= amount; a++) dp[a] = min(dp[a], dp[a-c]+1);
        return dp[amount] > amount ? -1 : dp[amount];
    }
};`
        }
    },

    "Kth Largest Element in an Array": {
        executionSpec: spec("VALUE_RETURN", "findKthLargest",
            [{ name: "nums", type: "int[]" }, { name: "k", type: "int" }],
            "int"
        ),
        testCases: [
            { input: args("[3,2,1,5,6,4]", "2"), expectedOutput: "5" },
            { input: args("[3,2,3,1,2,4,5,5,6]", "4"), expectedOutput: "4" }
        ],
        starterCode: {
            python: `class Solution:
    def findKthLargest(self, nums: list[int], k: int) -> int:
        nums.sort(reverse=True)
        return nums[k-1]
`,
            java: `import java.util.*;
class Solution {
    public int findKthLargest(int[] nums, int k) {
        Arrays.sort(nums);
        return nums[nums.length - k];
    }
}`,
            cpp: `#include <bits/stdc++.h>
using namespace std;
class Solution {
public:
    int findKthLargest(vector<int>& nums, int k) {
        sort(nums.begin(), nums.end());
        return nums[nums.size() - k];
    }
};`
        }
    },

    "Valid Palindrome": {
        executionSpec: spec("VALUE_RETURN", "isPalindrome",
            [{ name: "s", type: "string" }],
            "bool"
        ),
        testCases: [
            { input: args("A man, a plan, a canal: Panama"), expectedOutput: "true" },
            { input: args("race a car"), expectedOutput: "false" },
            { input: args(" "), expectedOutput: "true" }
        ],
        starterCode: {
            python: `class Solution:
    def isPalindrome(self, s: str) -> bool:
        cleaned = ''.join(c.lower() for c in s if c.isalnum())
        return cleaned == cleaned[::-1]
`,
            java: `class Solution {
    public boolean isPalindrome(String s) {
        StringBuilder sb = new StringBuilder();
        for (char c : s.toCharArray()) if (Character.isLetterOrDigit(c)) sb.append(Character.toLowerCase(c));
        String clean = sb.toString();
        return clean.equals(new StringBuilder(clean).reverse().toString());
    }
}`,
            cpp: `#include <bits/stdc++.h>
using namespace std;
class Solution {
public:
    bool isPalindrome(string s) {
        string clean;
        for (char c : s) if (isalnum(c)) clean += tolower(c);
        string rev = clean; reverse(rev.begin(), rev.end());
        return clean == rev;
    }
};`
        }
    }
};

// ---------------------------------------------------------------------------
// Fallback for problems not in PROBLEMS map
// ---------------------------------------------------------------------------
function makeFallback(title) {
    return {
        executionSpec: {
            python: { templateId: "VALUE_RETURN", functionName: "solve", params: [{ name: "n", type: "int" }], returnType: "int", deterministic: true },
            java: { templateId: "VALUE_RETURN", functionName: "solve", params: [{ name: "n", type: "int" }], returnType: "int", deterministic: true },
            cpp: { templateId: "VALUE_RETURN", functionName: "solve", params: [{ name: "n", type: "int" }], returnType: "int", deterministic: true }
        },
        testCases: [
            { input: args("1"), expectedOutput: "1" }
        ],
        starterCode: {
            python: `class Solution:\n    def solve(self, n: int) -> int:\n        # TODO: implement ${title}\n        return n\n`,
            java: `class Solution {\n    public int solve(int n) {\n        // TODO: implement ${title}\n        return n;\n    }\n}`,
            cpp: `#include <bits/stdc++.h>\nusing namespace std;\nclass Solution {\npublic:\n    int solve(int n) {\n        // TODO: implement ${title}\n        return n;\n    }\n};`
        }
    };
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------
async function main() {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to MongoDB\n");

    const problems = await Problem.find();
    console.log(`Found ${problems.length} problems\n`);

    let seeded = 0, fallback = 0;

    for (const problem of problems) {
        const data = PROBLEMS[problem.title] || makeFallback(problem.title);
        const isFallback = !PROBLEMS[problem.title];

        // Set executionSpec (new Layer 1 contract)
        problem.executionSpec = data.executionSpec;

        // Keep functionSignatures for legacy fallback in judgeRoutes.js
        // (will be removed after full migration is verified)
        if (data.functionSignatures) {
            problem.functionSignatures = data.functionSignatures;
        }

        // testCases: input is now a JSON array string
        problem.testCases = data.testCases.map((tc, idx) => ({
            input: tc.input,
            expectedOutput: tc.expectedOutput,
            isVisible: idx === 0  // first case visible in RUN mode
        }));

        problem.starterCode = {
            python: data.starterCode.python,
            java: data.starterCode.java,
            cpp: data.starterCode.cpp
        };

        await problem.save();
        const tag = isFallback ? "FALLBACK" : "SEEDED ";
        console.log(`  [${tag}] ${problem.title} — ${problem.testCases.length} TC(s)`);
        if (isFallback) fallback++; else seeded++;
    }

    console.log(`\nDone. Fully seeded: ${seeded} | Fallback: ${fallback}`);
    await mongoose.disconnect();
}

main().catch(err => {
    console.error("Seed failed:", err.message);
    process.exit(1);
});

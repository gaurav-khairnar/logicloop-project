function buildExecutable({ userCode, functionSignature }) {
    const signature = functionSignature || {};
    const functionName = signature.functionName || "";
    const params = Array.isArray(signature.params) ? signature.params : [];
    const returnType = (signature.returnType || "int").toLowerCase();

    const argumentBuilders = params
        .map((param, index) => {
            const type = (param.type || "string").toLowerCase();
            if (type === "int" || type === "integer") {
                return `int arg${index} = parseInt(lines, ${index});`;
            }
            if (type === "long") {
                return `long long arg${index} = parseLong(lines, ${index});`;
            }
            if (type === "double" || type === "float") {
                return `double arg${index} = parseDouble(lines, ${index});`;
            }
            if (type === "bool" || type === "boolean") {
                return `bool arg${index} = parseBool(lines, ${index});`;
            }
            if (type === "int[]") {
                return `vector<int> arg${index} = parseIntArray(lines, ${index});`;
            }
            if (type === "string[]") {
                return `vector<string> arg${index} = parseStringArray(lines, ${index});`;
            }
            return `string arg${index} = getLine(lines, ${index});`;
        })
        .join("\n    ");

    const invocationArgs = params.map((_, index) => `arg${index}`).join(", ");

    // Build the output statement based on declared return type
    let outputStatement;
    if (returnType === "bool" || returnType === "boolean") {
        outputStatement = `cout << (result ? "true" : "false");`;
    } else if (returnType === "int[]" || returnType === "vector<int>") {
        outputStatement = `
    cout << "[";
    for (size_t i = 0; i < result.size(); i++) {
        if (i > 0) cout << ",";
        cout << result[i];
    }
    cout << "]";`;
    } else if (returnType === "string[]" || returnType === "vector<string>") {
        outputStatement = `
    cout << "[";
    for (size_t i = 0; i < result.size(); i++) {
        if (i > 0) cout << ",";
        cout << result[i];
    }
    cout << "]";`;
    } else {
        outputStatement = `cout << result;`;
    }

    return `
#include <bits/stdc++.h>
using namespace std;

${userCode}

static string trimStr(const string& input) {
    size_t left = input.find_first_not_of(" \\t\\r\\n");
    if (left == string::npos) return "";
    size_t right = input.find_last_not_of(" \\t\\r\\n");
    return input.substr(left, right - left + 1);
}

static string getLine(const vector<string>& lines, int index) {
    if (index < 0 || index >= (int)lines.size()) return "";
    return trimStr(lines[index]);
}

static int parseInt(const vector<string>& lines, int index) {
    return stoi(getLine(lines, index));
}

static long long parseLong(const vector<string>& lines, int index) {
    return stoll(getLine(lines, index));
}

static double parseDouble(const vector<string>& lines, int index) {
    return stod(getLine(lines, index));
}

static bool parseBool(const vector<string>& lines, int index) {
    string value = getLine(lines, index);
    transform(value.begin(), value.end(), value.begin(), ::tolower);
    if (value == "true" || value == "1") return true;
    if (value == "false" || value == "0") return false;
    throw runtime_error("Invalid boolean value");
}

static vector<int> parseIntArray(const vector<string>& lines, int index) {
    string value = getLine(lines, index);
    for (char& ch : value) {
        if (ch == '[' || ch == ']' || ch == ',') ch = ' ';
    }
    stringstream ss(value);
    vector<int> result;
    int number;
    while (ss >> number) result.push_back(number);
    return result;
}

static vector<string> parseStringArray(const vector<string>& lines, int index) {
    string value = getLine(lines, index);
    for (char& ch : value) {
        if (ch == '[' || ch == ']' || ch == ',') ch = ' ';
    }
    stringstream ss(value);
    vector<string> result;
    string token;
    while (ss >> token) result.push_back(token);
    return result;
}

int main() {
    try {
        string rawInput((istreambuf_iterator<char>(cin)), istreambuf_iterator<char>());
        vector<string> lines;
        string line;
        stringstream lineStream(rawInput);
        while (getline(lineStream, line)) lines.push_back(line);

        ${argumentBuilders}

        Solution sol;
        auto result = sol.${functionName}(${invocationArgs});
        ${outputStatement}
        return 0;
    } catch (const exception& ex) {
        cerr << ex.what();
        return 1;
    }
}
`;
}

module.exports = {
    buildExecutable
};

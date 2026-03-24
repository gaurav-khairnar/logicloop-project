function buildExecutable({ userCode, functionSignature }) {
  const signature = functionSignature || {};
  const functionName = signature.functionName || "";
  const params = Array.isArray(signature.params) ? signature.params : [];
  const inputMode = signature.inputMode || "lines";

  const parserLines = params
    .map((param, index) => {
      const type = (param.type || "string").toLowerCase();
      if (type === "int" || type === "integer") {
        return `argsList.add(Integer.parseInt(getLine(lines, ${index})));`;
      }
      if (type === "long") {
        return `argsList.add(Long.parseLong(getLine(lines, ${index})));`;
      }
      if (type === "float" || type === "double") {
        return `argsList.add(Double.parseDouble(getLine(lines, ${index})));`;
      }
      if (type === "bool" || type === "boolean") {
        return `argsList.add(parseBoolean(getLine(lines, ${index})));`;
      }
      if (type === "int[]") {
        return `argsList.add(parseIntArray(getLine(lines, ${index})));`;
      }
      if (type === "string[]") {
        return `argsList.add(parseStringArray(getLine(lines, ${index})));`;
      }
      return `argsList.add(getLine(lines, ${index}));`;
    })
    .join("\n        ");

  return `
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.lang.reflect.Method;
import java.util.ArrayList;
import java.util.List;

${userCode}

public class Main {
    public static void main(String[] args) throws Exception {
        String functionName = "${functionName}";
        String inputMode = "${inputMode}";
        if (functionName == null || functionName.isEmpty()) {
            throw new RuntimeException("Function signature is missing functionName");
        }

        BufferedReader reader = new BufferedReader(new InputStreamReader(System.in));
        StringBuilder rawInput = new StringBuilder();
        String line;
        while ((line = reader.readLine()) != null) {
            if (rawInput.length() > 0) rawInput.append("\\n");
            rawInput.append(line);
        }

        Object[] invocationArgs = decodeInput(rawInput.toString(), inputMode);
        Solution solution = new Solution();
        Method targetMethod = findMethod(solution.getClass(), functionName, invocationArgs.length);
        if (targetMethod == null) {
            throw new RuntimeException("Missing required function: " + functionName);
        }

        try {
            Object result = targetMethod.invoke(solution, invocationArgs);
            System.out.print(normalizeOutput(result));
        } catch (IllegalArgumentException err) {
            throw new RuntimeException("Function signature mismatch: " + err.getMessage());
        } catch (RuntimeException err) {
            throw err;
        } catch (Exception err) {
            Throwable cause = err.getCause() == null ? err : err.getCause();
            throw new RuntimeException(cause.getMessage());
        }
    }

    private static Method findMethod(Class<?> clazz, String functionName, int paramCount) {
        Method[] methods = clazz.getMethods();
        for (Method method : methods) {
            if (method.getName().equals(functionName) && method.getParameterCount() == paramCount) {
                return method;
            }
        }
        return null;
    }

    private static Object[] decodeInput(String rawInput, String inputMode) {
        List<Object> argsList = new ArrayList<>();
        if ("json".equalsIgnoreCase(inputMode)) {
            throw new RuntimeException("JSON input mode is not implemented for Java adapter yet");
        }
        String[] lines = rawInput.split("\\\\r?\\\\n", -1);
        ${parserLines}
        return argsList.toArray();
    }

    private static String getLine(String[] lines, int index) {
        if (index < 0 || index >= lines.length) return "";
        return lines[index].trim();
    }

    private static boolean parseBoolean(String value) {
        String lower = value.trim().toLowerCase();
        if ("true".equals(lower) || "1".equals(lower)) return true;
        if ("false".equals(lower) || "0".equals(lower)) return false;
        throw new RuntimeException("Invalid boolean value");
    }

    private static int[] parseIntArray(String value) {
        String cleaned = value.replace("[", "").replace("]", "").trim();
        if (cleaned.isEmpty()) return new int[0];
        String[] tokens = cleaned.split("[,\\\\s]+");
        int[] output = new int[tokens.length];
        for (int i = 0; i < tokens.length; i++) {
            output[i] = Integer.parseInt(tokens[i]);
        }
        return output;
    }

    private static String[] parseStringArray(String value) {
        String cleaned = value.replace("[", "").replace("]", "").trim();
        if (cleaned.isEmpty()) return new String[0];
        String[] tokens = cleaned.split("[,\\\\s]+");
        for (int i = 0; i < tokens.length; i++) {
            tokens[i] = tokens[i].replace("\\"", "").trim();
        }
        return tokens;
    }

    private static String normalizeOutput(Object result) {
        if (result == null) return "null";
        if (result instanceof Boolean) {
            return ((Boolean) result) ? "true" : "false";
        }
        if (result instanceof int[]) {
            int[] arr = (int[]) result;
            StringBuilder sb = new StringBuilder("[");
            for (int i = 0; i < arr.length; i++) {
                if (i > 0) sb.append(",");
                sb.append(arr[i]);
            }
            sb.append("]");
            return sb.toString();
        }
        if (result instanceof String[]) {
            String[] arr = (String[]) result;
            StringBuilder sb = new StringBuilder("[");
            for (int i = 0; i < arr.length; i++) {
                if (i > 0) sb.append(",");
                sb.append(arr[i]);
            }
            sb.append("]");
            return sb.toString();
        }
        return String.valueOf(result);
    }
}
`;
}

module.exports = {
  buildExecutable
};


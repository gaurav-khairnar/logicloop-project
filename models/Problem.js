const mongoose = require('mongoose');

const problemSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true
    },

    statement: {
      type: String,
      required: true
    },

    difficulty: {
      type: String,
      required: true,
      enum: ['Easy', 'Medium', 'Hard']
    },

    inputFormat: {
      type: String
    },

    outputFormat: {
      type: String
    },

    constraints: {
      type: [String],
      default: []
    },

    // Display-only — never executed by the judge engine
    examples: [
      {
        input: {
          type: String,
          required: true
        },
        output: {
          type: String,
          required: true
        },
        explanation: {
          type: String
        }
      }
    ],

    starterCode: {
      java: {
        type: String,
        default:
          `public class Main {
    public static void main(String[] args) {
        
    }
}`
      },

      cpp: {
        type: String,
        default:
          `#include <iostream>
using namespace std;

int main() {
    return 0;
}`
      },

      python: {
        type: String,
        default:
          `def solve():
    pass`
      }
    },

    executionModel: {
      type: String,
      enum: ['FUNCTION', 'STDIN'],
      default: 'FUNCTION'
    },

    functionSignatures: {
      python: {
        functionName: { type: String, default: '' },
        params: {
          type: [
            {
              name: { type: String, default: '' },
              type: { type: String, default: 'string' }
            }
          ],
          default: []
        },
        returnType: { type: String, default: 'string' },
        inputMode: {
          type: String,
          enum: ['lines', 'json'],
          default: 'lines'
        }
      },
      java: {
        functionName: { type: String, default: '' },
        params: {
          type: [
            {
              name: { type: String, default: '' },
              type: { type: String, default: 'string' }
            }
          ],
          default: []
        },
        returnType: { type: String, default: 'string' },
        inputMode: {
          type: String,
          enum: ['lines', 'json'],
          default: 'lines'
        }
      },
      cpp: {
        functionName: { type: String, default: '' },
        params: {
          type: [
            {
              name: { type: String, default: '' },
              type: { type: String, default: 'string' }
            }
          ],
          default: []
        },
        returnType: { type: String, default: 'string' },
        inputMode: {
          type: String,
          enum: ['lines', 'json'],
          default: 'lines'
        }
      }
    },

    // ─── Execution Spec (Layer 1 — Static Contract) ───────────────────────────
    // Replaces functionSignatures as the source of truth for execution.
    // Each language key holds a fully explicit ExecutionSpec object.
    // Validated by executionSpec.validator.js at problem-save time.
    // Runtime never sees an invalid spec.
    executionSpec: {
      python: { type: Object, default: null },
      java: { type: Object, default: null },
      cpp: { type: Object, default: null }
    },

    // ─── Performance Limits ───────────────────────────────────────────────────
    timeLimitMs: { type: Number, default: 5000 },
    memLimitKb: { type: Number, default: 262144 },  // 256 MB

    // ─── Judge Test Cases ─────────────────────────────────────────────────────
    // isVisible: true  → executed in RUN mode (user sees input + actual output)
    // isVisible: false → submit-only (hidden, compared silently)
    // problem.examples is NEVER executed — it is display-only.
    // input: JSON array string, e.g. '["[2,7,11,15]","9"]'
    //        Each element corresponds to params[i] in the executionSpec.
    testCases: [
      {
        input: {
          type: String,
          required: true
        },
        expectedOutput: {
          type: String,
          required: true
        },
        isVisible: {
          type: Boolean,
          default: false
        }
      }
    ]
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('Problem', problemSchema, 'Problem');

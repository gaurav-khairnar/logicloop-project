/**
 * programGenerator.js — Layer 2: Program Generator
 *
 * Single entry point for all code generation.
 * Dispatches to the correct template based on executionSpec.templateId.
 *
 * Input:  (executionSpec, testCase, userCode, language)
 * Output: complete standalone source file (string)
 *
 * The generated file:
 *   - Compiles independently
 *   - Contains all required type definitions
 *   - Constructs inputs programmatically (NOT from stdin parsing)
 *   - Invokes the user's function
 *   - Serializes output deterministically
 *   - Prints exactly one normalized output value to stdout
 */

const { validateSpec } = require('../spec/executionSpec.validator');

const TEMPLATES = {
    VALUE_RETURN: require('./templates/VALUE_RETURN'),
    STRUCT_LINKED_LIST: require('./templates/STRUCT_LINKED_LIST'),
    STRUCT_BINARY_TREE: require('./templates/STRUCT_BINARY_TREE'),
    STRUCT_GRAPH: require('./templates/STRUCT_GRAPH'),
    STDIN_PROGRAM: require('./templates/STDIN_PROGRAM')
};

/**
 * @param {object} executionSpec - Validated spec for the given language
 * @param {object} testCase      - { input: string (JSON array), expectedOutput: string }
 * @param {string} userCode      - User's solution code (injected verbatim)
 * @param {string} language      - 'python' | 'java' | 'cpp'
 * @returns {string} Complete standalone source file
 */
function generate({ executionSpec, testCase, userCode, language }) {
    // Validate spec — throws if invalid. Runtime never proceeds with a bad spec.
    validateSpec(executionSpec, language);

    console.log('🏗️  PROGRAM GENERATOR (v2.0):');
    console.log('  Template ID:', executionSpec.templateId);
    console.log('  Language:', language);
    console.log('  Function:', executionSpec.functionName);
    console.log('  Test Input:', testCase.input);

    const template = TEMPLATES[executionSpec.templateId];
    if (!template) {
        throw new Error(`No template registered for templateId: ${executionSpec.templateId}`);
    }

    if (!template.supportedLanguages.includes(language)) {
        throw new Error(
            `Template ${executionSpec.templateId} does not support language: ${language}. ` +
            `Supported: ${template.supportedLanguages.join(', ')}`
        );
    }

    return template.generate({ executionSpec, testCase, userCode, language });
}

module.exports = { generate };

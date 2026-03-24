/**
 * executionSpec.validator.js
 *
 * Validates an ExecutionSpec object at problem-save time.
 * Throws a descriptive error if the spec is invalid.
 * Runtime never sees an invalid spec.
 */

const {
    VALID_TEMPLATES,
    ALL_VALID_TYPES,
    FUNCTION_TEMPLATES,
    TYPED_RETURN_TEMPLATES
} = require('./executionSpec.schema');

/**
 * Validates a single ExecutionSpec object.
 * @param {object} spec - The executionSpec for one language.
 * @param {string} language - 'python' | 'java' | 'cpp' (for error messages)
 * @throws {Error} if the spec is invalid
 */
function validateSpec(spec, language = 'unknown') {
    const ctx = `executionSpec[${language}]`;

    if (!spec || typeof spec !== 'object') {
        throw new Error(`${ctx}: must be a non-null object`);
    }

    // ── templateId ────────────────────────────────────────────────────────────
    if (!spec.templateId || typeof spec.templateId !== 'string') {
        throw new Error(`${ctx}.templateId: required string`);
    }
    if (!VALID_TEMPLATES.includes(spec.templateId)) {
        throw new Error(
            `${ctx}.templateId: "${spec.templateId}" is not valid. ` +
            `Must be one of: ${VALID_TEMPLATES.join(', ')}`
        );
    }

    // ── deterministic ─────────────────────────────────────────────────────────
    if (typeof spec.deterministic !== 'boolean') {
        throw new Error(`${ctx}.deterministic: required boolean (true or false)`);
    }

    // ── STDIN_PROGRAM: no further fields required ─────────────────────────────
    if (spec.templateId === 'STDIN_PROGRAM') return;

    // ── functionName ──────────────────────────────────────────────────────────
    if (FUNCTION_TEMPLATES.includes(spec.templateId)) {
        if (!spec.functionName || typeof spec.functionName !== 'string') {
            throw new Error(`${ctx}.functionName: required non-empty string`);
        }

        // ── params ──────────────────────────────────────────────────────────────
        if (!Array.isArray(spec.params) || spec.params.length === 0) {
            throw new Error(`${ctx}.params: required non-empty array`);
        }
        spec.params.forEach((param, i) => {
            if (!param.name || typeof param.name !== 'string') {
                throw new Error(`${ctx}.params[${i}].name: required non-empty string`);
            }
            if (!param.type || typeof param.type !== 'string') {
                throw new Error(`${ctx}.params[${i}].type: required string`);
            }
            if (!ALL_VALID_TYPES.includes(param.type)) {
                throw new Error(
                    `${ctx}.params[${i}].type: "${param.type}" is not valid. ` +
                    `Must be one of: ${ALL_VALID_TYPES.join(', ')}`
                );
            }
        });
    }

    // ── returnType (VALUE_RETURN only) ────────────────────────────────────────
    if (TYPED_RETURN_TEMPLATES.includes(spec.templateId)) {
        if (!spec.returnType || typeof spec.returnType !== 'string') {
            throw new Error(`${ctx}.returnType: required non-empty string`);
        }
        if (!ALL_VALID_TYPES.includes(spec.returnType)) {
            throw new Error(
                `${ctx}.returnType: "${spec.returnType}" is not valid. ` +
                `Must be one of: ${ALL_VALID_TYPES.join(', ')}`
            );
        }
    }
}

/**
 * Validates executionSpec for all languages present on a problem.
 * @param {object} executionSpec - { python?, java?, cpp? }
 * @throws {Error} if any language spec is invalid
 */
function validateProblemSpec(executionSpec) {
    if (!executionSpec || typeof executionSpec !== 'object') {
        throw new Error('executionSpec: required object with at least one language key');
    }
    const languages = Object.keys(executionSpec);
    if (languages.length === 0) {
        throw new Error('executionSpec: must have at least one language key');
    }
    for (const lang of languages) {
        validateSpec(executionSpec[lang], lang);
    }
}

module.exports = { validateSpec, validateProblemSpec };

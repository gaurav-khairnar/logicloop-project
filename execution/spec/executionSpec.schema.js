/**
 * executionSpec.schema.js
 *
 * Defines the closed type system for the judge.
 * Every field is explicit. No defaults. No inference.
 */

const VALID_TEMPLATES = Object.freeze([
    'VALUE_RETURN',
    'STRUCT_LINKED_LIST',
    'STRUCT_BINARY_TREE',
    'STRUCT_GRAPH',
    'STDIN_PROGRAM'
]);

const VALID_SCALAR_TYPES = Object.freeze([
    'int', 'long', 'double', 'bool', 'string'
]);

const VALID_ARRAY_TYPES = Object.freeze([
    'int[]', 'long[]', 'double[]', 'bool[]', 'string[]',
    'int[][]'   // matrix / 2-D grid
]);

// Struct types — used only by STRUCT_* templates.
// The judge defines the data structure; user code receives/returns it.
const VALID_STRUCT_TYPES = Object.freeze([
    'linked_list<int>',
    'binary_tree<int>',
    'graph_edges',   // edge list: [[u,v], ...]
    'grid'           // 2-D char/int grid
]);

const ALL_VALID_TYPES = Object.freeze([
    ...VALID_SCALAR_TYPES,
    ...VALID_ARRAY_TYPES,
    ...VALID_STRUCT_TYPES
]);

// Templates that require functionName + params
const FUNCTION_TEMPLATES = Object.freeze([
    'VALUE_RETURN',
    'STRUCT_LINKED_LIST',
    'STRUCT_BINARY_TREE',
    'STRUCT_GRAPH'
]);

// Templates that require a returnType declaration
const TYPED_RETURN_TEMPLATES = Object.freeze([
    'VALUE_RETURN'
]);

module.exports = {
    VALID_TEMPLATES,
    VALID_SCALAR_TYPES,
    VALID_ARRAY_TYPES,
    VALID_STRUCT_TYPES,
    ALL_VALID_TYPES,
    FUNCTION_TEMPLATES,
    TYPED_RETURN_TEMPLATES
};

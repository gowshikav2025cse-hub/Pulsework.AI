import { expect, test } from "@jest/globals";
import sum from "../../sum.js";

test.each([
    [1, 2, 3],
    [0, 1, 1],
    [1, 0, 1],
    [5, -2, 3],
    [-5, -2, -7],
    [-5, 2, -3],
])("adds %i + %i to equal %i", (a, b, expected) => {
    expect(sum(a, b)).toBe(expected);
});
import { expect, test } from "@jest/globals";
import User from "../src/models/User.js";

test("validates a user document without connecting to MongoDB", async () => {
    const user = new User({
        name: "Test User",
        email: "test@example.com",
        passwordHash: "bcrypt-hash",
    });

    await expect(user.validate()).resolves.toBeUndefined();
});

test("rejects an invalid email", async () => {
    const user = new User({
        name: "Test User",
        email: "not-an-email",
        passwordHash: "bcrypt-hash",
    });

    await expect(user.validate()).rejects.toMatchObject({
        errors: { email: expect.anything() },
    });
});

test("requires a password hash", async () => {
    const user = new User({ name: "Test User", email: "test@example.com" });

    await expect(user.validate()).rejects.toMatchObject({
        errors: { passwordHash: expect.anything() },
    });
});
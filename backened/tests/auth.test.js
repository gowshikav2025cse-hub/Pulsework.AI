import { beforeAll, beforeEach, describe, expect, jest, test } from "@jest/globals";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import request from "supertest";

const testSecret = "jest-only-secret-that-is-at-least-32-characters";
const userId = "64b000000000000000000001";
const users = new Map();

process.env.JWT_SECRET = testSecret;
process.env.MONGO_URL = "mongodb://127.0.0.1:27017/pulseworks_test";

const userModel = {
    create: jest.fn(async (data) => {
        if (users.has(data.email)) {
            const error = new Error("Duplicate email");
            error.code = 11000;
            throw error;
        }

        const user = { _id: userId, role: "member", ...data };
        users.set(data.email, user);
        return user;
    }),
    findOne: jest.fn(({ email }) => ({
        select: jest.fn(async () => users.get(email) || null),
    })),
};

const taskModel = { find: jest.fn() };

jest.unstable_mockModule("../src/models/User.js", () => ({ default: userModel }));
jest.unstable_mockModule("../src/models/Task.js", () => ({ default: taskModel }));
jest.unstable_mockModule("../src/models/Workspace.js", () => ({ default: {} }));
jest.unstable_mockModule("../src/models/wsUserMap.js", () => ({ default: {} }));

let app;

beforeAll(async () => {
    const { default: createApp } = await import("../src/app.js");
    app = createApp();
});

beforeEach(() => {
    users.clear();
    jest.clearAllMocks();
    taskModel.find.mockReset();
});

describe("authentication API", () => {
    test("signs up with a bcrypt hash and a verifiable JWT", async () => {
        const response = await request(app)
            .post("/api/auth/signup")
            .send({ name: "Test User", email: "test@example.com", password: "password123" });

        expect(response.status).toBe(201);
        expect(response.body.user).toEqual({
            id: userId,
            name: "Test User",
            email: "test@example.com",
            role: "member",
        });

        const passwordHash = userModel.create.mock.calls[0][0].passwordHash;
        expect(passwordHash).not.toBe("password123");
        await expect(bcrypt.compare("password123", passwordHash)).resolves.toBe(true);
        expect(jwt.verify(response.body.token, testSecret)).toMatchObject({
            userId,
            role: "member",
        });
    });

    test("logs in with the registered password", async () => {
        await request(app)
            .post("/api/auth/signup")
            .send({ name: "Test User", email: "test@example.com", password: "password123" })
            .expect(201);

        const response = await request(app)
            .post("/api/auth/login")
            .send({ email: "TEST@example.com", password: "password123" });

        expect(response.status).toBe(200);
        expect(jwt.verify(response.body.token, testSecret).userId).toBe(userId);
    });

    test("rejects an invalid email", async () => {
        const response = await request(app)
            .post("/api/auth/signup")
            .send({ name: "Test User", email: "not-an-email", password: "password123" });

        expect(response.status).toBe(400);
        expect(userModel.create).not.toHaveBeenCalled();
    });

    test("rejects a missing password", async () => {
        const response = await request(app)
            .post("/api/auth/signup")
            .send({ name: "Test User", email: "test@example.com" });

        expect(response.status).toBe(400);
        expect(userModel.create).not.toHaveBeenCalled();
    });

    test("rejects duplicate email registration", async () => {
        const payload = { name: "Test User", email: "test@example.com", password: "password123" };
        await request(app).post("/api/auth/signup").send(payload).expect(201);

        const response = await request(app).post("/api/auth/signup").send(payload);

        expect(response.status).toBe(409);
    });

    test("requires a token on protected routes and accepts a valid token", async () => {
        await request(app).get("/api/tasks").expect(401);
        expect(taskModel.find).not.toHaveBeenCalled();

        taskModel.find.mockReturnValue({ sort: jest.fn().mockResolvedValue([]) });
        const token = jwt.sign({ userId, role: "member" }, testSecret, { expiresIn: "1h" });
        const response = await request(app)
            .get("/api/tasks")
            .set("Authorization", `Bearer ${token}`);

        expect(response.status).toBe(200);
        expect(response.body).toEqual([]);
        expect(taskModel.find).toHaveBeenCalledWith({ userId });
    });
});
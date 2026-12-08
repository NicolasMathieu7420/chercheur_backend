/**
 * @jest-environment node
 */
require("dotenv").config();
const request = require("supertest");
const mongoose = require("mongoose");
const app = require("./app");
const User = require("./models/users");

// Every user created by these tests uses this prefix so they can be cleaned up safely
const TEST_EMAIL_PREFIX = "jest.signup.";
const TEST_EMAIL_REGEX = new RegExp(
  `^${TEST_EMAIL_PREFIX.replace(/\./g, "\\.")}`,
);

const makeEmail = () =>
  `${TEST_EMAIL_PREFIX}${Date.now()}.${Math.floor(Math.random() * 1e6)}@test.com`;

const validUser = () => ({
  username: "John",
  email: makeEmail(),
  password: "Azerty123!",
});

beforeAll(async () => {
  // Connect only if the app has not already opened a connection
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(process.env.CONNECTION_STRING, {
      connectTimeoutMS: 2000,
    });
  }
});

afterEach(async () => {
  await User.deleteMany({ email: TEST_EMAIL_REGEX });
});

afterAll(async () => {
  await User.deleteMany({ email: TEST_EMAIL_REGEX });
  await mongoose.connection.close();
});

describe("POST /users/signup", () => {
  describe("successful signup", () => {
    it("creates a user with the mandatory fields and returns a token", async () => {
      const body = validUser();

      const res = await request(app).post("/users/signup").send(body);

      expect(res.statusCode).toBe(200);
      expect(res.body.result).toBe(true);
      expect(typeof res.body.token).toBe("string");
      expect(res.body.token.length).toBeGreaterThan(0);
    });

    it("stores the user in MongoDB with the right fields", async () => {
      const body = validUser();

      const res = await request(app).post("/users/signup").send(body);
      const saved = await User.findOne({ email: body.email });

      expect(saved).not.toBeNull();
      expect(saved.username).toBe(body.username);
      expect(saved.email).toBe(body.email);
      expect(saved.token).toBe(res.body.token);
      expect(saved.googleID).toBeUndefined();
      expect(saved.appleID).toBeUndefined();
    });

    it("does not store the password in plain text", async () => {
      const body = validUser();

      await request(app).post("/users/signup").send(body);
      const saved = await User.findOne({ email: body.email });

      expect(saved.password).toBeDefined();
      expect(saved.password).not.toBe(body.password);
    });

    it("does not return the password in the response", async () => {
      const body = validUser();

      const res = await request(app).post("/users/signup").send(body);

      expect(JSON.stringify(res.body)).not.toContain(body.password);
      expect(res.body.password).toBeUndefined();
    });

    it("stores the optional googleID when provided", async () => {
      const body = { ...validUser(), googleID: "google-123456" };

      const res = await request(app).post("/users/signup").send(body);
      const saved = await User.findOne({ email: body.email });

      expect(res.body.result).toBe(true);
      expect(saved.googleID).toBe("google-123456");
      expect(saved.appleID).toBeUndefined();
    });

    it("stores the optional appleID when provided", async () => {
      const body = { ...validUser(), appleID: "apple-654321" };

      const res = await request(app).post("/users/signup").send(body);
      const saved = await User.findOne({ email: body.email });

      expect(res.body.result).toBe(true);
      expect(saved.appleID).toBe("apple-654321");
      expect(saved.googleID).toBeUndefined();
    });

    it("stores both googleID and appleID when provided", async () => {
      const body = {
        ...validUser(),
        googleID: "google-123456",
        appleID: "apple-654321",
      };

      const res = await request(app).post("/users/signup").send(body);
      const saved = await User.findOne({ email: body.email });

      expect(res.body.result).toBe(true);
      expect(saved.googleID).toBe("google-123456");
      expect(saved.appleID).toBe("apple-654321");
    });
  });

  describe("missing or empty mandatory fields", () => {
    const mandatoryFields = ["username", "email", "password"];

    it.each(mandatoryFields)(
      'refuses the signup when "%s" is missing',
      async (field) => {
        const body = validUser();
        delete body[field];

        const res = await request(app).post("/users/signup").send(body);

        expect(res.body.result).toBe(false);
        expect(res.body.error).toBe("Missing or empty fields");
        expect(res.body.token).toBeUndefined();
      },
    );

    it.each(mandatoryFields)(
      'refuses the signup when "%s" is an empty string',
      async (field) => {
        const body = { ...validUser(), [field]: "" };

        const res = await request(app).post("/users/signup").send(body);

        expect(res.body.result).toBe(false);
        expect(res.body.error).toBe("Missing or empty fields");
      },
    );

    it("refuses the signup when the body is empty", async () => {
      const res = await request(app).post("/users/signup").send({});

      expect(res.body.result).toBe(false);
      expect(res.body.error).toBe("Missing or empty fields");
    });

    it("does not create any user in MongoDB when a field is missing", async () => {
      const body = validUser();
      delete body.password;

      await request(app).post("/users/signup").send(body);
      const saved = await User.findOne({ email: body.email });

      expect(saved).toBeNull();
    });
  });

  describe("already existing user", () => {
    it("refuses a second signup with the same email", async () => {
      const body = validUser();

      const first = await request(app).post("/users/signup").send(body);
      expect(first.body.result).toBe(true);

      const second = await request(app)
        .post("/users/signup")
        .send({ ...body, username: "Jane" });

      expect(second.body.result).toBe(false);
      expect(second.body.error).toBe("User already exists");
      expect(second.body.token).toBeUndefined();
    });

    it("keeps only one document in MongoDB for that email", async () => {
      const body = validUser();

      await request(app).post("/users/signup").send(body);
      await request(app).post("/users/signup").send(body);

      const count = await User.countDocuments({ email: body.email });
      expect(count).toBe(1);
    });
  });
});

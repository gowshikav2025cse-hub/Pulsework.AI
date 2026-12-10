import requireAuth from "../../middlewares/auth";
import {beforeEach, expect, test, describe, jest} from "@jest/globals";
describe("test requireAuth middleware", () => {
   let req, res, next;
   beforeEach(() => {
       req = {
           get: jest.fn().mockReturnValue("")
       };
       res = {
           status: jest.fn().mockReturnThis(),
           json: jest.fn()
       };
       next = jest.fn();
   });
   test("Auth head is missing", () => {
    requireAuth(req, res, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ message: "Login required" });
    expect(next).not.toHaveBeenCalled();
   });

   test("Authorization token does not use the expected Bearer format", () => {
    req.get.mockReturnValue("Token invalid-token");

    requireAuth(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ message: "Login required" });
    expect(next).not.toHaveBeenCalled();
   });

    test("Rejects an invalid Bearer token", () => {
     const token = "ndeiwdwiefehferhfeir";
     req.get.mockReturnValue(`Bearer ${token}`);

     requireAuth(req, res, next);

     expect(res.status).toHaveBeenCalledWith(401);
     expect(res.json).toHaveBeenCalledWith({ message: "Invalid or expired token" });
     expect(next).not.toHaveBeenCalled();
    });
})
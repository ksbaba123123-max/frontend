import { api } from "./client";
import type { User } from "./types";

export const usersApi = {
  profile() {
    return api.get<{ user: User }>("/users/profile");
  },
};

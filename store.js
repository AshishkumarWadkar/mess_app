import { create } from 'zustand';

const useStore = create((set) => ({
  users: [],
  addUser: (user) =>
    set((state) => ({
      users: [...state.users, user],
    })),
}));

export default useStore;

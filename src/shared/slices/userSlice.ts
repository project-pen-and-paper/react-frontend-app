import { createSlice } from "@reduxjs/toolkit";

interface UserState {
    username: string | null;
    image: string | null;
}

export const userSlice = createSlice({
    name: "user",
    initialState: {
        username: null,
        image: null,
    } as UserState,
    reducers: {
        setUser: (state, action: { payload: { username: string | null; image: string | null } }) => {
            state.username = action.payload.username;
            state.image = action.payload.image;
        },
    },
});

export const { setUser } = userSlice.actions;

export default userSlice.reducer;
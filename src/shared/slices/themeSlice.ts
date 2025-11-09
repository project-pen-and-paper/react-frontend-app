import { createSlice } from "@reduxjs/toolkit";

interface ThemeState {
    mode: "light" | "dark";
    defaultIconSize: string;
    iconColor: string;
}

export const themeSlice = createSlice({
    name: "theme",
    initialState: {
        mode: "light",
        defaultIconSize: "30",
        iconColor: "var(--icon-color)"
    } as ThemeState,
    reducers: {
        toggleTheme: (state) => {
            state.mode = state.mode === "light" ? "dark" : "light";
        },
    },
});

export const { toggleTheme } = themeSlice.actions;

export default themeSlice.reducer;
    
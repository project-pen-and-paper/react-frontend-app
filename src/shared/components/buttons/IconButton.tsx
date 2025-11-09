import { useAppSelector } from "@/app/storeHooks";

interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    children: React.ReactNode;
    onClick?: () => void;
}

function IconButton({ children, ...props }: IconButtonProps) {
    const { mode } = useAppSelector(state => state.theme);
    const hoverBg = mode === "light" ? "hover:bg-neutral-400/75" : "hover:bg-gray-200/50";
    const { className, ...rest } = props;

    return (
        <button
            className={`p-2 rounded-full transition-colors duration-200 hover:cursor-pointer ${hoverBg} ${className}`}
            {...rest}
        >
            {children}
        </button>
    );
}

export default IconButton;
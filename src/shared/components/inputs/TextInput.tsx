
interface TextInputProps {
    placeholder?: string;
    label?: string;
    value?: string;
    onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
    onFocus?: (e: React.FocusEvent<HTMLInputElement>) => void;
    onBlur?: (e: React.FocusEvent<HTMLInputElement>) => void;
}

function TextInput({ placeholder = "Enter text", label, value, onChange, onFocus, onBlur }: TextInputProps) {
    return (
        <span className="grid grid-cols-6 gap-1 content-center">
            <label className="text-theme-800 text-lg col-span-1 flex items-center justify-center">{label}</label>
            <input
                className="p-2 px-3 outline-none border border-theme-400 transition-colors duration-200 bg-theme-fg focus:bg-theme-200  rounded-md text-lg col-span-5"
                onFocus={onFocus}
                onBlur={onBlur}
                type="text" 
                placeholder={placeholder} 
                value={value} 
                onChange={onChange} />
        </span>
    )
}

export default TextInput;
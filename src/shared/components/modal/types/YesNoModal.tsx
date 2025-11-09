

function YesNoModal({ ok, no, cancel }: { ok: () => void; no: () => void; cancel: () => void }) {
    function yesClicked() {
        ok();
    }

    function noClicked() {
        no();
    }

    function outsideClicked() {
        cancel();
    }

    return (
        <div onClick={outsideClicked} className="absolute top-0 left-0 h-screen w-screen flex items-center justify-center bg-black/60 text-theme-txt">
            <div className="bg-theme-bg rounded shadow-lg w-1/4 min-h-1/4 flex flex-col" onClick={(e) => e.stopPropagation()}>
                <div className="flex-1 border-b border-theme-800">
                    <h2 className="text-2xl px-4 py-2">Are you sure?</h2>
                </div>
                <div className="flex-10 p-4">
                    <p>This action cannot be undone.</p>
                </div>
                <div className="flex-0 flex justify-end gap-4 py-3 pr-4 border-t border-theme-800">
                    <button onClick={yesClicked} className="bg-theme-600 text-theme-txt px-6 py-2 rounded cursor-pointer hover:bg-theme-400 transition-colors">Yes</button>
                    <button onClick={noClicked} className="bg-theme-600 text-theme-txt px-6 py-2 rounded cursor-pointer hover:bg-theme-400 transition-colors">No</button>
                </div>
            </div>
        </div>
    );
}

export default YesNoModal;
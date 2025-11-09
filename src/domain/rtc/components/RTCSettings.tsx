import { useState } from "react";
import ConnectionManager from "../services/connectionManager";

function RTCSettings() {
    const [offerObject, setOfferObject] = useState("");
    const [hostOfferObject, setHostAnswerObject] = useState("");
    const [guestAnswerObject, setGuestAnswerObject] = useState("");

    const onGenerateOffer = () => {
        ConnectionManager.getInstance().p2pConnAsHost(true).then(({ id, offerOrAnswer, ice }) => {
            setOfferObject(JSON.stringify({ id, offerOrAnswer, ice }));
        });
    }

    const onReceiveOffer = () => {
        try {
            const offer = JSON.parse(hostOfferObject);
            if (!offer.id || !offer.offerOrAnswer) {
                alert("Invalid offer object");
                return;
            }
            ConnectionManager.getInstance().p2pConnAsGuest(offer).then(({ id, offerOrAnswer, ice }) => {
                setGuestAnswerObject(JSON.stringify({ id, offerOrAnswer, ice }));
            });
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        } catch (e: unknown) {
            alert("Invalid JSON");
        }
    };

    const onReceiveAnswer = () => {
        try {
            const answer = JSON.parse(guestAnswerObject);
            if (!answer.id || !answer.offerOrAnswer) {
                alert("Invalid answer object");
                return;
            }
            ConnectionManager.getInstance().acceptAnswerAsHost(answer).then(() => {
                alert("Answer accepted and synced");

                
            });
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        } catch (e: unknown) {
            alert("Invalid JSON");
        }
    };

    return (
        <div className="flex flex-col gap-4">
            <button onClick={onGenerateOffer}>Generate offer object as host</button>
            <textarea placeholder="Offer object" value={offerObject} onChange={(e) => setOfferObject(e.target.value)} />
            <button onClick={onReceiveOffer}>Receive offer object as guest</button>
            <textarea placeholder="Answer object (as guest)" value={hostOfferObject} onChange={(e) => setHostAnswerObject(e.target.value)} />
            <button onClick={onReceiveAnswer}>Receive answer object as host</button>
            <textarea placeholder="Answer object (as host)" value={guestAnswerObject} onChange={(e) => setGuestAnswerObject(e.target.value)} />
        </div>
    );
}

export default RTCSettings;
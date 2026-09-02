import { leaderboardButton } from "../ui/buttons/leaderboardButton";
import { SidePanel } from "../ui/SidePanel";

export class RightPanel extends SidePanel {
    constructor() {
        super();
        this.setAnchor(1, 0);
        this.addElement(leaderboardButton);
    }
};

export const rightPanel = new RightPanel();
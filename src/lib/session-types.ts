export type PlayerSession = {
  id: number;
  phone: string;
  displayName: string;
  region: string;
  xp: number;
  level: number;
  streak: number;
  puzzlesCompleted: number;
  status: "active" | "banned";
};

export type AdminSession = {
  id: number;
  email: string;
  role: "owner" | "editor";
};

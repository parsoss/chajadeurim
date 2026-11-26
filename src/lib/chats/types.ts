export type ChatRoomSummary = {
  id: string;
  createdAt: string;
  post: { id: string; title: string; kind: "lost" | "found" };
  owner: { id: string; nickname: string };
  requester: { id: string; nickname: string };
  unreadCount: number;
  messages: { body: string; createdAt: string }[];
};

export type ChatRoom = {
  id: string;
  post: { id: string; title: string };
  owner: { id: string; nickname: string };
  requester: { id: string; nickname: string };
  messages: {
    id: string;
    body: string;
    createdAt: string;
    sender: { id: string; nickname: string };
  }[];
};

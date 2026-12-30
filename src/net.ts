import { PROTOCOL, type Look, type ClientMessage, type PlayerState, type ServerMessage, type TradeOp } from '../shared/protocol.ts';

export interface NetHandlers {
  onWelcome(id: number): void;
  onState(players: PlayerState[]): void;
  /** The server speaks a newer form of the messages than this page does. */
  onOld(): void;
  onFull(): void;
  onConnection(online: boolean): void;
  /** Another player did one step of a quest. */
  onStep(ware: string, id: string): void;
  /** Another player took a quest from its giver. */
  onTake(quest: string, from: number): void;
  /** The creatures' state from the leading game, and another player's hit on one of them. */
  onFoes(list: number[][]): void;
  onHit(foe: number, amount: number, from: number): void;
  /** Another player asks this one into their party. */
  onInvited(from: number, name: string): void;
  /** Another player hands this one a thing from their bag. */
  onGiven(from: number, name: string, item: string, back: boolean): void;
  /** A word about a trade from another player (src/trade.ts). */
  onTrade(from: number, name: string, op: TradeOp, items?: string[], coins?: number, seal?: string): void;
  /** What another player's figure is doing. */
  onAct(from: number, kind: string, foe?: number, skill?: string, amount?: number): void;
  /** A gathering place has been emptied for everyone: `by` got what was there (nought: it was empty already), and it is back in `back` seconds. */
  onPicked(node: number, by: number, back: number): void;
  /** On coming in: the gathering places that are empty right now, each with the seconds until it is back. */
  onNodes(list: [number, number][]): void;
}

/** The link to the game server. It reconnects on its own and joins again under the same name. */
export class Net {
  private socket: WebSocket | null = null;
  private stopped = false;

  constructor(
    private readonly look: Look,
    private readonly name: string,
    /** What the character brings back from last time: its token, and where it stood. */
    private readonly resume: () => { key: string; x?: number; z?: number },
    private readonly handlers: NetHandlers,
  ) {
    this.connect();
  }

  private connect(): void {
    const scheme = location.protocol === 'https:' ? 'wss' : 'ws';
    // Next to the page, wherever it is served from: /ws at home, /glowmere/ws on the hosted copy.
    const socket = new WebSocket(`${scheme}://${location.host}${import.meta.env.BASE_URL}ws`);
    this.socket = socket;
    socket.addEventListener('open', () => {
      this.handlers.onConnection(true);
      this.send({ t: 'join', name: this.name, look:this.look, v: PROTOCOL, ...this.resume() });
    });
    socket.addEventListener('message', (event) => {
      const message = JSON.parse(String(event.data)) as ServerMessage;
      if (message.t === 'welcome') this.handlers.onWelcome(message.id);
      else if (message.t === 'state') this.handlers.onState(message.players);
      else if (message.t === 'step') this.handlers.onStep(message.ware, message.id);
      else if (message.t === 'take') this.handlers.onTake(message.quest, message.from);
      else if (message.t === 'foes') this.handlers.onFoes(message.list);
      else if (message.t === 'hit') this.handlers.onHit(message.foe, message.amount, message.from);
      else if (message.t === 'act') this.handlers.onAct(message.from, message.kind, message.foe, message.skill, message.amount);
      else if (message.t === 'invited') this.handlers.onInvited(message.from, message.name);
      else if (message.t === 'given') this.handlers.onGiven(message.from, message.name, message.item, message.back);
      else if (message.t === 'trade') this.handlers.onTrade(message.from, message.name, message.op, message.items, message.coins, message.seal);
      else if (message.t === 'picked') this.handlers.onPicked(message.node, message.by, message.back);
      else if (message.t === 'nodes') this.handlers.onNodes(message.list);
      else if (message.t === 'old') this.handlers.onOld();
      else if (message.t === 'full') {
        this.stopped = true;
        this.handlers.onFull();
      }
    });
    socket.addEventListener('close', () => {
      if (this.stopped) return;
      this.handlers.onConnection(false);
      window.setTimeout(() => this.connect(), 2000);
    });
  }

  send(message: ClientMessage): void {
    if (this.socket?.readyState === WebSocket.OPEN) this.socket.send(JSON.stringify(message));
  }

  /** Whether the server can be spoken to right now. */
  get open(): boolean {
    return this.socket?.readyState === WebSocket.OPEN;
  }
}

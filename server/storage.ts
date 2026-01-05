import { Song, InsertSong, Nft, InsertNft, Merchandise, InsertMerchandise, BtsContent, InsertBts, Perk, InsertPerk, Pitch, InsertPitch } from "@shared/schema";

export interface IStorage {
  // Songs
  getSongs(): Promise<Song[]>;
  createSong(song: InsertSong): Promise<Song>;
  
  // NFTs
  getNfts(): Promise<Nft[]>;
  createNft(nft: InsertNft): Promise<Nft>;
  
  // Merchandise
  getMerchandise(): Promise<Merchandise[]>;
  createMerchandise(item: InsertMerchandise): Promise<Merchandise>;
  
  // BTS
  getBtsContent(): Promise<BtsContent[]>;
  createBtsContent(content: InsertBts): Promise<BtsContent>;
  
  // Perks
  getPerks(): Promise<Perk[]>;
  createPerk(perk: InsertPerk): Promise<Perk>;

  // Pitches
  getPitches(): Promise<Pitch[]>;
  createPitch(pitch: InsertPitch): Promise<Pitch>;
}

export class MemStorage implements IStorage {
  private songs: Map<number, Song>;
  private nfts: Map<number, Nft>;
  private merchandise: Map<number, Merchandise>;
  private bts: Map<number, BtsContent>;
  private perks: Map<number, Perk>;
  private pitches: Map<number, Pitch>;
  private currentIds: { [key: string]: number };

  constructor() {
    this.songs = new Map();
    this.nfts = new Map();
    this.merchandise = new Map();
    this.bts = new Map();
    this.perks = new Map();
    this.pitches = new Map();
    this.currentIds = { songs: 1, nfts: 1, merch: 1, bts: 1, perks: 1, pitches: 1 };
    
    // Seed some initial data for NBA Josh / Out The Mud Records LTD
    this.seed();
  }

  private seed() {
    this.createSong({ 
      title: "Out The Mud", 
      artist: "NBA Josh", 
      albumArt: "https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17", 
      releaseDate: "2024-01-01", 
      streamCount: 154320, 
      audioUrl: "#",
      isUpcoming: false,
      dspLink: "https://spotify.com"
    });

    this.createSong({ 
      title: "Real Time Grind", 
      artist: "NBA Josh", 
      albumArt: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745", 
      releaseDate: new Date(Date.now() + 86400000 * 3).toISOString(), // 3 days from now
      streamCount: 0, 
      audioUrl: "#",
      isUpcoming: true,
      dspLink: "https://apple.com"
    });
    
    this.createNft({
      name: "Genesis OTM Pass",
      description: "Exclusive access to Out The Mud Records inner circle.",
      imageUrl: "https://images.unsplash.com/photo-1620641788421-7a1c342ea42e",
      price: "0.5 ETH",
      edition: "1/50",
      dropDate: "Coming Soon"
    });

    this.createMerchandise({
      name: "OTM Signature Hoodie",
      description: "Premium heavy-weight hoodie with embossed logo.",
      price: "$85.00",
      imageUrl: "https://images.unsplash.com/photo-1556821840-3a63f95609a7",
      category: "Apparel"
    });

    this.createBtsContent({
      type: "video",
      title: "In the Studio with Josh",
      url: "#",
      thumbnailUrl: "https://images.unsplash.com/photo-1598488035139-bdbb2231ce04"
    });

    this.createPerk({
      title: "Early Access",
      description: "Hear new tracks 48 hours before release.",
      tier: "Premium",
      icon: "Music"
    });
  }

  async getSongs(): Promise<Song[]> { return Array.from(this.songs.values()); }
  async createSong(song: InsertSong): Promise<Song> {
    const id = this.currentIds.songs++;
    const newSong = { ...song, id, streamCount: song.streamCount ?? 0 };
    this.songs.set(id, newSong);
    return newSong;
  }

  async getNfts(): Promise<Nft[]> { return Array.from(this.nfts.values()); }
  async createNft(nft: InsertNft): Promise<Nft> {
    const id = this.currentIds.nfts++;
    const newNft = { ...nft, id };
    this.nfts.set(id, newNft);
    return newNft;
  }

  async getMerchandise(): Promise<Merchandise[]> { return Array.from(this.merchandise.values()); }
  async createMerchandise(item: InsertMerchandise): Promise<Merchandise> {
    const id = this.currentIds.merch++;
    const newItem = { ...item, id };
    this.merchandise.set(id, newItem);
    return newItem;
  }

  async getBtsContent(): Promise<BtsContent[]> { return Array.from(this.bts.values()); }
  async createBtsContent(content: InsertBts): Promise<BtsContent> {
    const id = this.currentIds.bts++;
    const newContent = { ...content, id };
    this.bts.set(id, newContent);
    return newContent;
  }

  async getPerks(): Promise<Perk[]> { return Array.from(this.perks.values()); }
  async createPerk(perk: InsertPerk): Promise<Perk> {
    const id = this.currentIds.perks++;
    const newPerk = { ...perk, id };
    this.perks.set(id, newPerk);
    return newPerk;
  }

  async getPitches(): Promise<Pitch[]> { return Array.from(this.pitches.values()); }
  async createPitch(pitch: InsertPitch): Promise<Pitch> {
    const id = this.currentIds.pitches++;
    const newPitch = { ...pitch, id };
    this.pitches.set(id, newPitch);
    return newPitch;
  }
}

export const storage = new MemStorage();

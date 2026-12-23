import BossBattleLobby from "@/components/BossBattleLobby";

export default function BossBattlesPage() {
  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-10">
      <div className="mb-8">
        <p className="furniture text-[#EA580C]">
          Multiplayer
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#F5F5F0]">
          Boss Battles
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#A3A3A3]">
          Create a quiz room and invite up to three friends, or join a match
          with a 6-character code. Answer fast, score high, and claim the MVP
          crown.
        </p>
      </div>

      <BossBattleLobby />
    </div>
  );
}

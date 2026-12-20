import BossBattleLobby from "@/components/BossBattleLobby";

export default function BossBattlesPage() {
  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-10">
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8F2432]">
          Multiplayer
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#F4F4F5]">
          Boss Battles
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#A1A1AA]">
          Create a quiz room and invite up to three friends, or join a match
          with a 6-character code. Answer fast, score high, and claim the MVP
          crown.
        </p>
      </div>

      <BossBattleLobby />
    </div>
  );
}

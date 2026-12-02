import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AudioPlayer from "./AudioPlayer";

// jsdom n'implémente pas les médias : on stubbe play/pause sur le prototype.
const playMock = vi.fn();
const pauseMock = vi.fn();

describe("AudioPlayer", () => {
  beforeEach(() => {
    playMock.mockReset();
    pauseMock.mockReset();
    // Promesse jamais résolue : aucun update React asynchrone en fin de test.
    playMock.mockReturnValue(new Promise(() => {}));
    HTMLMediaElement.prototype.play = playMock as unknown as typeof HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.pause = pauseMock as unknown as typeof HTMLMediaElement.prototype.pause;
  });

  it("lance la lecture au premier clic", () => {
    render(<AudioPlayer src="/audios/q1.mp3" />);
    const button = screen.getByRole("button", { name: "Écouter la question" });
    fireEvent.click(button);
    expect(playMock).toHaveBeenCalledOnce();
    expect(screen.getByRole("button", { name: "Arrêter la lecture de la question" })).toBeTruthy();
  });

  it("bascule lecture/pause à chaque clic", () => {
    render(<AudioPlayer src="/audios/q1.mp3" />);
    const button = screen.getByRole("button", { name: "Écouter la question" });
    fireEvent.click(button);
    expect(playMock).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole("button", { name: "Arrêter la lecture de la question" }));
    expect(pauseMock).toHaveBeenCalledOnce();
    expect(screen.getByRole("button", { name: "Écouter la question" })).toBeTruthy();
  });

  it("disparaît si le fichier audio est indisponible", async () => {
    playMock.mockRejectedValueOnce(new DOMException("NotSupportedError"));
    render(<AudioPlayer src="/audios/q999.mp3" />);
    fireEvent.click(screen.getByRole("button", { name: "Écouter la question" }));
    await waitFor(() => {
      expect(screen.queryByRole("button")).toBeNull();
    });
  });
});

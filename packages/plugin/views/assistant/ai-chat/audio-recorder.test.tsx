import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import * as obsidian from "obsidian";

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement>;
let button: ButtonProps;
jest.mock("./button", () => ({
  Button: (props: ButtonProps) => {
    button = props;
    return null;
  },
}));
jest.mock("../provider", () => ({ usePlugin: () => ({}) }));

import { AudioRecorder } from "./audio-recorder";

const flush = () => new Promise(resolve => setImmediate(resolve));
const click = async () => {
  button.onClick?.({} as React.MouseEvent<HTMLButtonElement>);
  await flush();
};

describe("chat microphone button", () => {
  const getUserMedia = jest.fn();
  const start = jest.fn();
  const notice = jest
    .spyOn(obsidian, "Notice")
    .mockImplementation(() => ({}) as obsidian.Notice);

  beforeEach(() => {
    jest.clearAllMocks();
    Object.defineProperty(globalThis, "navigator", {
      configurable: true,
      value: { mediaDevices: { getUserMedia } },
    });
    Object.assign(globalThis, {
      MediaRecorder: jest.fn(() => ({ start })),
    });
    renderToStaticMarkup(<AudioRecorder onTranscriptionComplete={jest.fn()} />);
  });

  it("starts recording when clicked", async () => {
    getUserMedia.mockResolvedValue({ getTracks: () => [] });
    await click();
    expect(start).toHaveBeenCalled();
    expect(notice).not.toHaveBeenCalled();
  });

  it("does not submit the message form it sits in", () => {
    expect(button.type).toBe("button");
  });

  it("says why recording could not start", async () => {
    getUserMedia.mockRejectedValue(new Error("Permission denied"));
    await click();
    expect(notice).toHaveBeenCalledWith(
      "Couldn't start recording: Permission denied",
      expect.any(Number)
    );
  });
});

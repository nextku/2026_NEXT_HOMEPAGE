import React, {
  forwardRef,
  RefObject,
  useEffect,
  useImperativeHandle,
  useRef,
} from "react";
import * as S from "styles/join/style";
import { createLaunchScene, LaunchScene as Engine } from "./launchEngine";

import RocketImg from "public/assets/join/rocket.png";
import EarthImg from "public/assets/join/earth.jpg";
import EarthSmallImg from "public/assets/join/earth-1800.jpg";

export type LaunchSceneHandle = {
  /** 발사한다. 로켓이 화면을 벗어날 즈음 onOpen 이 불린다. */
  trigger: () => void;
  setHover: (hover: boolean) => void;
};

type Props = {
  /** 지원 안내가 열려 있는가. 닫히면 로켓이 돌아온다. */
  open: boolean;
  /** 지원을 마쳤는가. 로켓이 떠나고 돌아오지 않는다. */
  launched: boolean;
  onOpen: () => void;
  /** 발사 때 함께 밀려나는 글 묶음 */
  copyRef: RefObject<HTMLElement>;
};

/**
 * 지원 안내 화면의 배경: 별, 지구, 로켓.
 * 움직임은 launchEngine 이 맡고, 여기서는 요소를 놓고 상태를 전해주기만 한다.
 */
const LaunchScene = forwardRef<LaunchSceneHandle, Props>(function LaunchScene(
  { open, launched, onOpen, copyRef },
  ref,
) {
  const stage = useRef<HTMLDivElement>(null);
  const world = useRef<HTMLDivElement>(null);
  const earth = useRef<HTMLDivElement>(null);
  const atmosphere = useRef<HTMLDivElement>(null);
  const rocket = useRef<HTMLButtonElement>(null);
  const stars = useRef<HTMLCanvasElement>(null);
  const fx = useRef<HTMLCanvasElement>(null);
  const engine = useRef<Engine | null>(null);

  // 엔진은 한 번만 만든다. 그 뒤에 바뀐 onOpen 도 불리도록 ref 로 건넨다.
  const onOpenRef = useRef(onOpen);
  onOpenRef.current = onOpen;

  useEffect(() => {
    if (
      !stage.current ||
      !world.current ||
      !earth.current ||
      !atmosphere.current ||
      !rocket.current ||
      !stars.current ||
      !fx.current
    ) {
      return;
    }
    const scene = createLaunchScene(
      {
        stage: stage.current,
        world: world.current,
        earth: earth.current,
        atmosphere: atmosphere.current,
        rocket: rocket.current,
        stars: stars.current,
        fx: fx.current,
        copy: copyRef.current,
      },
      { onOpen: () => onOpenRef.current() },
    );
    engine.current = scene;
    return () => {
      scene.destroy();
      engine.current = null;
    };
  }, [copyRef]);

  useEffect(() => {
    if (!open) engine.current?.close();
  }, [open]);

  useEffect(() => {
    engine.current?.setLaunched(launched);
  }, [launched]);

  useImperativeHandle(
    ref,
    () => ({
      trigger: () => engine.current?.trigger(),
      setHover: (hover) => engine.current?.setHover(hover),
    }),
    [],
  );

  return (
    <S.Scene ref={stage}>
      <canvas ref={stars} aria-hidden="true" />
      <S.SceneWorld ref={world}>
        <S.Earth ref={earth}>
          {/* 좁은 화면에는 작은 그림을 보낸다. 지평선만 보이므로 실제 폭보다 작게 알려도 충분하다. */}
          <img
            src={EarthImg.src}
            srcSet={`${EarthSmallImg.src} 1800w, ${EarthImg.src} 3600w`}
            sizes="(max-width: 1000px) 150vw, 190vw"
            alt=""
            draggable={false}
          />
        </S.Earth>
        <S.Atmosphere ref={atmosphere} />
        <canvas ref={fx} aria-hidden="true" />
        <S.RocketButton
          ref={rocket}
          type="button"
          aria-label="15기 지원 안내 열기"
          onClick={() => engine.current?.trigger()}
          onPointerEnter={(e) => {
            if (e.pointerType === "mouse") engine.current?.setHover(true);
          }}
          onPointerLeave={() => engine.current?.setHover(false)}
        >
          <img src={RocketImg.src} alt="" draggable={false} />
        </S.RocketButton>
      </S.SceneWorld>
    </S.Scene>
  );
});

export default LaunchScene;

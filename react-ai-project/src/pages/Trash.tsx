import "./App.css";
import FancyButton from "../components/FancyButton";
import CircularText from "../components/CircularText";
import "@/components/CircularText.css";
import TextType from "../components/TextType";
import "@/components/TextType.css";
import CardSwap, { Card } from "../components/CardSwap";

function LoginPage() {
  return (
    <>
      <h1 className="text-3xl font-bold">Hello world22!</h1>;
      <FancyButton />
      <div className="h-screen flex items-center justify-center bg-black text-white">
        <CircularText text="ReactBits • Circular Text • " />
      </div>
      <div style={{ height: "600px", position: "relative" }}>
        <CardSwap
          cardDistance={60}
          verticalDistance={70}
          delay={5000}
          pauseOnHover={false}
        >
          <Card className="bg-blue-300">
            <h3 className="bg-amber-300">Card 1</h3>
            <p className="bg-red-400">Your content here</p>
          </Card>
          <Card>
            <h3>Card 2</h3>
            <p>Your content here</p>
          </Card>
          <Card>
            <h3>Card 3</h3>
            <p>Your content here</p>
          </Card>
        </CardSwap>
      </div>
      <TextType
        text={["Text typing effect", "for your websites", "Happy coding!"]}
        typingSpeed={75}
        pauseDuration={1500}
        showCursor
        cursorCharacter="_"
        texts={[
          "Welcome to React Bits! Good to see you!",
          "Build some amazing experiences!",
        ]}
        deletingSpeed={50}
        variableSpeedEnabled={false}
        variableSpeedMin={60}
        variableSpeedMax={120}
        cursorBlinkDuration={0.5}
      />
    </>
  );
}

export default LoginPage;

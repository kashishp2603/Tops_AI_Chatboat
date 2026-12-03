
import asyncio

from agent.graph import ask_agent


async def main():

    print("TOPS Technologies AI Assistant")
    print("--------------------------------")

    question = input("You: ")

    answer = await ask_agent(question)

    print("\nTOPS Assistant:", answer)


if __name__ == "__main__":
    asyncio.run(main())

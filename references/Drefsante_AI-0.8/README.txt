Set up Instructions for classical interface
-------------------------------------------

JAVA jdk-20 must be installed on the machine.

Just unzip and type in a command prompt: java -jar bloodbowl-0.8.jar. Should be easy!

Check out different articles of https://drefsante.blogspot.com/ for more information!


Set up Instructions to use bot with Botbowl interface
-----------------------------------------------------

The Drefsante AI can be used in Bot Bowl interface that allows different bots to compete.
See https://njustesen.github.io/botbowl/ for more information about this project and how to use it.
Following instructions explain only how to configure the Drefsante AI in BotBowl.

JAVA jdk-20 must be installed on the machine and environment variable JAVA_HOME must be specified.
(example JAVA_HOME=D:\Users\jdk-20)

Configuration file 'drefsante_bot.cfg' must be edited with parameters:

temporaryFolder = path to an existing folder where files can be created/deleted
jarPathName = path to the .jar file that contains bot core implementation (and also its own UI interface)

Limitation with Botbowl:
------------------------
- Games with same id cannot be run in parallel - but a priori this should not happen;
- Bot has some problems due to an issue in BotBowl with 'Heated' player - see https://github.com/njustesen/botbowl/issues/240
  (-> in this case, default team set-up of BotBowl is used);
- Bot is running slower than than the pure Java version (and with less functionalities, some skills are not used in Botbowl);
- It is not possible to use the option 'Save' when running a game with this bot;

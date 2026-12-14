import spec from "../../SPEC.md?raw";

export const sample = spec.split("\x60\x60\x60")[1].trim().replaceAll("\r\n", "\n");

function program(...lines: string[]) {
  return ["class shuru", ...lines.map(line => "  " + line), "chhutti"].join("\n");
}

export const hello = program('maan lo naam = "Duniya";', 'likho "Namaste, ", naam, "!";');

export const guide = [
  {
    title: "Start & end",
    description: "Begin with class shuru and finish with chhutti. Put your statements between them. End each simple statement with a semicolon.",
    code: program('likho "Namaste!";'),
  },
  {
    title: "Variables",
    description: "Use maan lo to give a variable its first value. Use = to change it or += to add to it.",
    code: program("maan lo marks = 75;", "marks += 5;", "likho marks;"),
  },
  {
    title: "Print",
    description: "Use likho to print a line. Separate values with commas and include any spaces you want in the text.",
    code: program('likho "Room ", 12, " is open.";'),
  },
  {
    title: "Input",
    description: "Use poochho with one quoted prompt. The program waits for a reply and treats numeric replies as numbers.",
    code: program('maan lo naam = poochho "Aapka naam? ";', 'likho "Hello, ", naam;'),
  },
  {
    title: "Operators",
    description: "Use +, -, *, / and % for maths. Compare values with ==, !=, <, >, <= or >=. Combine boolean results with aur, ya and ulta.",
    code: program("maan lo total = 4 * 5 + 2;", "likho total;", "likho total > 10 aur total % 2 == 0;"),
  },
  {
    title: "Conditions",
    description: "Use agar to test a condition, nahi toh agar for another test and warna for everything else. Put each branch inside braces.",
    code: program("maan lo score = 82;", "agar (score >= 90) {", '  likho "A";', "} nahi toh agar (score >= 75) {", '  likho "B";', "} warna {", '  likho "C";', "}"),
  },
  {
    title: "Loops",
    description: "Use ratta jab tak to repeat a block while its condition is sahi. Update the counter so the loop can finish.",
    code: program("maan lo i = 1;", "ratta jab tak (i <= 3) {", "  likho i;", "  i += 1;", "}"),
  },
];

export const examples = [
  { title: "Personal greeting", description: "Ask for a name and print a welcome message.",
    code: program('maan lo name = poochho "Naam? ";', 'likho "Welcome, ", name, "!";') },
  { title: "Split a bill", description: "Divide the total equally among friends.",
    code: program("maan lo bill = 450;", "maan lo friends = 3;", 'likho "Each pays ", bill / friends;') },
  { title: "Even or odd", description: "Use a remainder to check a number.",
    code: program('maan lo n = poochho "Number? ";', "agar (n % 2 == 0) {", '  likho "Even";', "} warna {", '  likho "Odd";', "}") },
  { title: "Countdown", description: "Count backwards from five to one.",
    code: program("maan lo n = 5;", "ratta jab tak (n > 0) {", "  likho n;", "  n -= 1;", "}", 'likho "Go!";') },
  { title: "Multiplication table", description: "Print the first ten multiples of seven.",
    code: program("maan lo i = 1;", "ratta jab tak (i <= 10) {", '  likho "7 x ", i, " = ", 7 * i;', "  i += 1;", "}") },
  { title: "Sum of numbers", description: "Add the numbers from one to ten.",
    code: program("maan lo sum = 0;", "maan lo i = 1;", "ratta jab tak (i <= 10) {", "  sum += i;", "  i += 1;", "}", "likho sum;") },
];

export const errors = [
  ["Dhyan kahan hai? Line 2 mein ';' bhool gaye.", "A statement is missing its semicolon.", "Add a semicolon at the end of the indicated statement."],
  ["Yeh 'x' kaun hai? Pehle maan lo.", "The name x is unknown in this block.", "Check the spelling or declare x with maan lo before using it."],
  ["Zero se divide? Murga bano!", "The divisor for / or % is zero.", "Check that the divisor is nonzero before calculating."],
  ["Kab tak ratta maaroge? Loop ruk hi nahi raha.", "The program reached the step or time limit.", "Check that the loop condition can become false or exit with chup."],
];

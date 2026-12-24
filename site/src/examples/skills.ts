function skill(name: string, request: string, description: string) {
  return { description, name, prompt: name + ' ' + request, request };
}

export const skills = {
  mockup: skill(
    '$mockup',
    'Let me try three ways to open a strategy game set in a busy harbor.',
    'Try your agent’s designs, then send back your picks and notes.',
  ),
  report: skill(
    '$report',
    'Show me when streaming makes a music dashboard faster, with a slider to slow down one panel.',
    'Ask a question and test your agent’s recommendation in a working demo.',
  ),
};

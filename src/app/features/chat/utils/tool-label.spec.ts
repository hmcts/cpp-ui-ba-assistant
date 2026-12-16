import { toolLabel } from './tool-label';

describe('toolLabel', () => {
  it('names the file and the line range read', () => {
    expect(
      toolLabel('read_source_file', {
        repo: 'cpp-context-hearing',
        path: 'a/B.java',
        start_line: 10,
        end_line: 20
      })
    ).toBe('read cpp-context-hearing/a/B.java:10-20');
    expect(toolLabel('read_source_file', { repo: 'r', path: 'p' })).toBe('read r/p');
  });

  it('names the folder listed and the search made', () => {
    expect(toolLabel('list_source_dir', { repo: 'r' })).toBe('list r/');
    expect(toolLabel('search_source', { repo: 'r', query: 'Handles' })).toBe(
      'search "Handles" in r'
    );
  });

  it('says how the git history was searched', () => {
    expect(toolLabel('search_git_history', { repo: 'r', code_grep: 'x' })).toBe(
      'git history r — code "x"'
    );
    expect(toolLabel('search_git_history', { repo: 'r', message_grep: 'CCT-1' })).toBe(
      'git history r — msg "CCT-1"'
    );
    expect(toolLabel('search_git_history', { repo: 'r', path: 'p' })).toBe(
      'git history r — path p'
    );
    expect(toolLabel('search_git_history', { repo: 'r' })).toBe('git history r');
    expect(toolLabel('git_file_history', { repo: 'r', path: 'p' })).toBe('git history r/p');
  });

  it('shortens a commit to nine characters', () => {
    expect(toolLabel('git_commit_details', { repo: 'r', sha: '0123456789abcdef' })).toBe(
      'git show r@012345678'
    );
  });

  it('falls back to the tool name, whatever the input', () => {
    expect(toolLabel('get_estate_graph', { repo: 'r' })).toBe('get_estate_graph');
    expect(toolLabel('read_source_file', null)).toBe('read /');
  });
});

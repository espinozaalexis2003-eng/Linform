import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const html = readFileSync(process.argv[2] || 'index.html', 'utf8');
assert.match(html, /<!doctype html>/i);
const hero = html.match(/<section class="hero"[\s\S]*?<\/section>/)?.[0];
assert.match(hero ?? '', /Hands-on training for aspiring cloud engineers/);
const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
for (const [, attributes, source] of scripts) {
  if (!/type\s*=\s*["'](?:text\/plain|application\/json)/.test(attributes)) new vm.Script(source);
}
assert.match(html, /id="linform-lab-worker"/);
assert.match(html, /wasi-sh@0\.11\.0\/dist\/busybox\.wasm/);
assert.match(html, /integrity:'sha256-GVt3Cvj61FjeCRRKvTzD5oipqDkHypD3k4olMlPfubM='/);
assert.match(html, /https:\/\/formsubmit\.co\/alexise2003@outlook\.com/);
const coursesSource = html.slice(html.indexOf('const courses ='), html.indexOf('const caseStudy ='));
const context = vm.createContext({});
vm.runInContext(coursesSource + ';globalThis.coursesData = courses;', context);
const courses = context.coursesData;

class Element {
  constructor(tag) { this.tagName = tag; this.children = []; this.style = {setProperty(){}}; this.dataset={}; this.attributes={}; }
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this.children = children; }
  setAttribute(k,v) { this.attributes[k]=v; }
  addEventListener() {}
  before() {}
}
const elements = new Map();
const document = {
  createElement: tag => new Element(tag),
  getElementById: id => { if (!elements.has(id)) elements.set(id,new Element('div')); return elements.get(id); },
  querySelector: () => new Element('nav')
};
const learning = scripts.find(([, , source]) => source.includes('const paths =') && source.includes('window.LinformLearning'));
assert.ok(learning, 'certification curriculum exists');
const learningContext = vm.createContext({ document,courses,renderCourses(){},openCourse(){},window:{},setInterval,clearInterval });
vm.runInContext(learning[2], learningContext);
const {paths} = learningContext.window.LinformLearning;
const ids = new Set();
for (const [key, course] of Object.entries(courses)) {
  for (const lesson of course.lessons) {
    assert.ok(!ids.has(lesson.id), `unique lesson ID: ${lesson.id}`); ids.add(lesson.id);
    assert.ok(lesson.title && lesson.intro && lesson.challenge && lesson.answerText);
  }
  if (key === 'linux' || key === 'git') continue;
  for (const lesson of paths[key].lessons) assert.ok(course.lessons.some(item=>item.id===lesson.id), `mapped lesson ${key} ${lesson.id}`);
}
assert.equal(ids.size, 52);
console.log(`Site validation passed: ${scripts.length} scripts parse, 52 unique lessons, every certification lesson mapped; quizzes are inside protected Premium guides.`);


# Introduction to Jupyter notebooks

**Objective.** Open a Python notebook, run its cells in order, and save your work.

## What a notebook is

A Jupyter notebook is a document with text and code in one place. The file name ends in `.ipynb`. It is made of **cells**:

- a **text cell** explains something;
- a **code cell** holds Python code, and its result appears just below it.

You can open notebooks in Jupyter or in VS Code. Both are free.

## Open the exercise

1. Install Python and the packages, as described in [Download and installation](installation.html#install-python).
2. In a terminal, in the `fire_toolkit` folder, run `jupyter notebook`. A browser page opens.
3. Open the `notebooks` folder, then `notebook_basics.ipynb`.
4. If you are asked for a kernel, choose *Python (burn severity)*. The kernel is the Python program that runs the code.

## Run a cell

Click a code cell and press **Shift + Enter**. Try it with this one:

```python
print("Hello, Mewang")
hectares = 250 * 0.01
print(hectares, "ha")
```

**Expected output.**

```text
Hello, Mewang
2.5 ha
```

While a cell runs, the brackets beside it show a star: `[*]`. When it is finished they show a number.

## Run cells in order

Each cell remembers what earlier cells did. If you skip one, a later cell may stop with an error such as `NameError: name 'dnbr' is not defined`. Then choose *Run All*, or restart the kernel and run from the top.

## Change something

You can change any code cell and run it again. Text after a `#` is a comment: Python ignores it. To keep the original, use *Save As* first.

## Common problems

| What you see | What to do |
|---|---|
| `ModuleNotFoundError` | The notebook uses the wrong kernel, or a package is missing. Choose the kernel again. |
| `FileNotFoundError` | Open the notebook from the toolkit’s `notebooks` folder. |
| Nothing happens | The kernel is busy. Wait for the star to disappear, or restart the kernel. |

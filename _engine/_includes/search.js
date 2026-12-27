function show_post(i, visible) {
    var o = document.getElementById("post_" + i)
    if (o != null) o.style.display = visible ? "block" : "none"
}

function filter(s) {
    var words = s.split(/\s+/)
    var search_words = []
    for (var i = 0; i < words.length; ++i) {
        var word = words[i]
        if (word.length < 3) continue
        search_words[search_words.length] = word
    }
    var visible = {}
    for (var i = 0; i < search_words.length; ++i) {
        var word = search_words[i].toLowerCase()
        for (var s in ri) {
            if (s.indexOf(word) < 0) continue
            var refs = ri[s]
            for (var j = 0; j < refs.length; ++j) {
                if (i == 0 || visible[refs[j]] == i)
                    visible[refs[j]] = i + 1
            }
        }
    }
    for (var i = 1; i <= nb_posts; ++i) {
        show_post(i, search_words.length ? (visible[i] == search_words.length) : true)
    }
}

function init_search(caption) {
  var search_obj = search_object()
  search_obj.placeholder = caption
  filter(search_obj.value)
  search_obj.style.visibility = "visible"
  document.addEventListener("keydown", handle_key)
}

// Keyboard control of the home page:
//   "/"      focus the search
//   j, k     next and previous post
//   Enter    open the selected post, or go from the search to its first result
//   Esc      clear the search
function handle_key(event) {
  if (event.defaultPrevented || event.isComposing) return
  if (event.ctrlKey || event.altKey || event.metaKey) return
  var search_obj = search_object()
  var key = event.key
  var in_search = event.target == search_obj

  if (key == "Escape" && (in_search || search_obj.value)) {
    search_obj.value = ""
    filter("")
    search_obj.blur()
  } else if (key == "Enter" && in_search) {
    select_post(1)
  } else if (is_editable(event.target)) {
    return
  } else if (key == "/" || (event.code == "Slash" && key == ".")) {
    // On the Russian PC layout the "/" key types ".".
    search_obj.focus()
    search_obj.select()
  } else if (key == "j" || key == "\u043e") { // The same key in Russian.
    select_post(1)
  } else if (key == "k" || key == "\u043b") {
    select_post(-1)
  } else {
    return
  }
  event.preventDefault()
}

function is_editable(target) {
  return target.isContentEditable || /^(input|textarea|select)$/i.test(target.tagName)
}

// Moves the focus to the next (1) or the previous (-1) visible post. The focus
// is the selection, so the browser scrolls to the post and opens it by Enter.
function select_post(step) {
  var links = []
  var current = -1
  for (var i = nb_posts; i >= 1; --i) {
    var post = document.getElementById("post_" + i)
    if (post == null || post.style.display == "none") continue
    var link = post.querySelector("a")
    if (link == document.activeElement) current = links.length
    links[links.length] = link
  }
  var next = current < 0 ? 0 : current + step
  if (next >= 0 && next < links.length) links[next].focus()
}

function search_object() {
  return document.getElementById("search")
}

const express = require("express");
const Post = require("../models/Post");
const auth = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/", auth, async (req, res) => {
    try {
        const { title, content } = req.body;

        if (!title || !content) {
            return res.status(400).json({ message: "Title and content are required" });
        }

        const post = new Post({
            title,
            content,
            author: req.user.name,
            authorId: req.user.id
        });

        await post.save();

        res.json(post);
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
});

router.get("/", async (req, res) => {
    try {
        const posts = await Post.find().sort({ createdAt: -1 });
        res.json(posts);
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
});

router.put("/:id", auth, async (req, res) => {
    try {
        const post = await Post.findById(req.params.id);

        if (!post) {
            return res.status(404).json({ message: "Post not found" });
        }

        if (post.authorId !== req.user.id) {
            return res.status(403).json({ message: "Unauthorized" });
        }

        const { title, content } = req.body;

        if (!title || !content) {
            return res.status(400).json({ message: "Title and content are required" });
        }

        post.title = title;
        post.content = content;

        await post.save();

        res.json(post);
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
});

router.delete("/:id", auth, async (req, res) => {
    try {
        const post = await Post.findById(req.params.id);

        if (!post) {
            return res.status(404).json({ message: "Post not found" });
        }

        if (post.authorId !== req.user.id) {
            return res.status(403).json({ message: "Unauthorized" });
        }

        await post.deleteOne();

        res.json({ message: "Post Deleted" });
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
});

router.post("/:id/comment", auth, async (req, res) => {
    try {
        const post = await Post.findById(req.params.id);

        if (!post) {
            return res.status(404).json({ message: "Post not found" });
        }

        const { text } = req.body;

        if (!text) {
            return res.status(400).json({ message: "Comment text is required" });
        }

        post.comments.push({
            userId: req.user.id,
            user: req.user.name,
            text
        });

        await post.save();

        res.json(post);
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
});

router.delete("/:postId/comment/:commentId", auth, async (req, res) => {
    try {
        const post = await Post.findById(req.params.postId);

        if (!post) {
            return res.status(404).json({ message: "Post not found" });
        }

        const comment = post.comments.id(req.params.commentId);

        if (!comment) {
            return res.status(404).json({ message: "Comment not found" });
        }

        if (comment.userId !== req.user.id && post.authorId !== req.user.id) {
            return res.status(403).json({ message: "Unauthorized" });
        }

        comment.remove();
        await post.save();

        res.json(post);
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
});

module.exports = router;